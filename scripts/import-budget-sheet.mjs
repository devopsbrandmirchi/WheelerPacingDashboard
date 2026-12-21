/**
 * Converts the "All Dealers Pacing Sheets - Master.xlsx" workbook into a JSON snapshot for the Overview page.
 *
 *   npm run import:budget -- "<path to the .xlsx>"
 *   (or set BUDGET_SHEET_XLSX; the path may also be omitted if the file is in your Downloads folder)
 *
 * Reads CACHED cell values only (the workbook is a Google Sheets export whose formulas are not recalculated here).
 * Nothing is corrected silently: every irregularity found in the sheet is recorded as a warning/info entry on the dealer
 * (and listed in the report), while the values themselves are copied exactly as they appear in the sheet.
 *
 * Outputs (both git-ignored because they contain real dealer data and the repository is public):
 *   src/modules/budgetSheet/data/budget-sheet.json
 *   docs/project-management/BUDGET_SHEET_IMPORT_REPORT.md
 */
import ExcelJS from "exceljs";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_JSON = join(ROOT, "src", "modules", "budgetSheet", "data", "budget-sheet.json");
const OUT_REPORT = join(ROOT, "docs", "project-management", "BUDGET_SHEET_IMPORT_REPORT.md");
const DEFAULT_FILE = join(homedir(), "Downloads", "All Dealers Pacing Sheets - Master.xlsx");

const ROSTER_SHEET = "Sheet1";
const CATEGORY_SHEET = "Category List";
const HEADER_ROW = 4;
const PCT_TOLERANCE = 0.001;
const AMOUNT_TOLERANCE = 0.5;

/**
 * Value of a cell: the cached formula result, plain text for rich text/hyperlinks, `null` when empty.
 * exceljs reports the cached result of a formula as `undefined` when it is 0 (the XML holds `<v>0</v>`), so for
 * numeric formula cells (`numericFormula`: Amount, Effective %, Total Budget) a missing result is read as 0.
 */
function cellValue(cell, { numericFormula = false } = {}) {
  const v = cell.value;
  if (v === null || v === undefined) return null;
  if (typeof v === "object" && !(v instanceof Date)) {
    if ("result" in v || "sharedFormula" in v || "formula" in v) {
      if (v.result === undefined) return numericFormula ? 0 : null;
      return normalise(v.result);
    }
    if ("richText" in v) return v.richText.map((r) => r.text).join("");
    if ("text" in v) return v.text;
    if ("error" in v) return null;
  }
  return normalise(v);
}

function normalise(v) {
  if (v && typeof v === "object" && "error" in v) return null;
  return v;
}

const text = (v) => (v === null || v === undefined ? null : String(v));
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
const round2 = (n) => Math.round(n * 100) / 100;

/** Roster formula -> name of the dealer sheet it reads `B2` from. */
function sheetNameFromFormula(cell) {
  const formula = typeof cell.value === "object" && cell.value ? cell.value.formula : null;
  if (!formula) return null;
  const m = formula.match(/(?:'((?:[^']|'')+)'|([A-Za-z0-9_]+))!\$?B\$?2/);
  if (!m) return null;
  return (m[1] ?? m[2]).replace(/''/g, "'");
}

function addWarning(list, severity, code, message) {
  list.push({ severity, code, message });
}

async function main() {
  const source = process.argv[2] ?? process.env.BUDGET_SHEET_XLSX ?? DEFAULT_FILE;
  if (!existsSync(source)) {
    console.error(`Workbook not found: ${source}\nPass the path: npm run import:budget -- "C:\\path\\to\\All Dealers Pacing Sheets - Master.xlsx"`);
    process.exit(1);
  }

  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile(source);

  const rosterWs = wb.getWorksheet(ROSTER_SHEET);
  const categoryWs = wb.getWorksheet(CATEGORY_SHEET);
  if (!rosterWs || !categoryWs) throw new Error(`Expected sheets "${ROSTER_SHEET}" and "${CATEGORY_SHEET}" were not found.`);

  // ---- category list (A2:A..)
  const categories = [];
  categoryWs.eachRow((row, n) => {
    if (n === 1) return;
    const v = text(cellValue(row.getCell(1)));
    if (v) categories.push(v.trim());
  });
  const categorySet = new Set(categories);

  // ---- roster header
  const rosterHeader = {};
  rosterWs.getRow(1).eachCell((cell, col) => {
    rosterHeader[String(cellValue(cell)).trim()] = col;
  });
  const required = ["Dealer Name", "Manager", "Categories", "Google Ads ID", "Account Status", "Total Budget"];
  for (const h of required) if (!rosterHeader[h]) throw new Error(`Roster column "${h}" not found.`);
  const col = (row, header) => cellValue(row.getCell(rosterHeader[header]));

  const dealers = [];
  const rosterWarnings = [];
  const usedSheets = new Set();

  for (let r = 2; r <= rosterWs.rowCount; r++) {
    const row = rosterWs.getRow(r);
    const name = text(col(row, "Dealer Name"))?.trim();
    if (!name || name.startsWith("TOTAL")) continue;

    const warnings = [];
    const budgetCell = row.getCell(rosterHeader["Total Budget"]);
    const sheetName = sheetNameFromFormula(budgetCell);
    const rosterBudget = num(cellValue(budgetCell, { numericFormula: true }));
    const ws = sheetName ? wb.getWorksheet(sheetName) : undefined;

    const dealer = {
      id: `D${String(dealers.length + 1).padStart(3, "0")}`,
      rosterRow: r,
      name,
      manager: text(col(row, "Manager"))?.trim() ?? null,
      category: text(col(row, "Categories"))?.trim() ?? null,
      googleAdsId: text(col(row, "Google Ads ID"))?.trim() ?? null,
      accountPresentIn: text(col(row, "Account Present in which Account"))?.trim() ?? null,
      ga4PropertyId: text(col(row, "GA4 Property ID"))?.toString().trim() || null,
      homePage: text(col(row, "Home Page Link"))?.trim() ?? null,
      status: text(col(row, "Account Status"))?.trim() ?? null,
      statusReason: text(col(row, "Account Status Reason"))?.trim() ?? null,
      remarks: text(col(row, "Remarks"))?.trim() ?? null,
      monthlyBudget: rosterBudget,
      sheetName: ws ? ws.name : null,
      sheetBudget: null,
      campaigns: [],
      sheetTotal: null,
      warnings,
    };

    if (!ws) {
      addWarning(warnings, "warning", "missing-sheet", `No dealer sheet found for "${name}" (roster formula points to "${sheetName}").`);
      dealers.push(dealer);
      continue;
    }
    usedSheets.add(ws.name);

    // ---- sheet header (A1 = dealer name, B2 = monthly budget)
    const title = text(cellValue(ws.getCell("A1")))?.trim();
    if (title !== name) addWarning(warnings, "warning", "title-mismatch", `Sheet title "${title}" differs from roster name "${name}".`);
    dealer.sheetBudget = num(cellValue(ws.getCell("B2")));
    if (dealer.sheetBudget !== dealer.monthlyBudget) {
      addWarning(warnings, "warning", "budget-mismatch", `Roster budget ${dealer.monthlyBudget} differs from the sheet's Monthly Budget ${dealer.sheetBudget}.`);
    }

    const note = text(cellValue(ws.getCell("D2")));
    if (note && /placeholder/i.test(note)) addWarning(warnings, "info", "budget-placeholder", note.trim());

    // ---- table header (row 4): map by header text because 3 sheets lack "Campaign Type"
    const header = {};
    ws.getRow(HEADER_ROW).eachCell((cell, c) => {
      const h = text(cellValue(cell))?.trim();
      if (h) header[h] = c;
    });
    for (const h of ["Subcampaign", "Category", "Location", "% Budget", "Amount"]) {
      if (!header[h]) throw new Error(`Sheet "${ws.name}" is missing the "${h}" column on row ${HEADER_ROW}.`);
    }
    if (!header["Campaign Type"]) addWarning(warnings, "info", "no-type-column", 'Sheet has no "Campaign Type" column.');

    // ---- campaign rows: from row 5 until the TOTAL row
    let totalRow = null;
    const seen = new Map();
    let overrides = 0;
    for (let rr = HEADER_ROW + 1; rr <= ws.rowCount; rr++) {
      const wr = ws.getRow(rr);
      const first = cellValue(wr.getCell(1));
      if (typeof first === "string" && first.trim().toUpperCase() === "TOTAL") {
        totalRow = wr;
        break;
      }
      const get = (h, opts) => (header[h] ? cellValue(wr.getCell(header[h]), opts) : null);
      const rawName = get("Subcampaign");
      const category = text(get("Category"))?.trim() || null;
      const location = text(get("Location"))?.trim() || null;
      const type = text(get("Campaign Type"))?.trim() || null;
      const percent = num(get("% Budget"));
      const override = num(get("$ Override (optional)"));
      const amount = num(get("Amount", { numericFormula: true }));
      const effective = num(get("Effective %", { numericFormula: true }));

      if (rawName === null && !category && !location && percent === null && amount === null) {
        addWarning(warnings, "warning", "empty-row", `Row ${rr} is empty inside the campaign table (skipped).`);
        continue;
      }

      const campaignWarnings = [];
      const campaignName = text(rawName)?.trim() ?? "";
      if (!campaignName) campaignWarnings.push("blank-name");
      if (!category) campaignWarnings.push("blank-category");
      else if (!categorySet.has(category)) campaignWarnings.push("unknown-category");
      if (!location) campaignWarnings.push("blank-location");
      if (percent === null && amount === null) campaignWarnings.push("no-amount");
      if (/^\(no campaign data/i.test(campaignName)) campaignWarnings.push("placeholder-row");
      if (override !== null) overrides++;

      if (campaignWarnings.includes("blank-name")) addWarning(warnings, "warning", "blank-name", `Row ${rr} has no campaign name${amount ? ` but carries ${amount}` : ""}.`);
      if (campaignWarnings.includes("unknown-category")) addWarning(warnings, "warning", "unknown-category", `Row ${rr}: category "${category}" is not in the Category List.`);
      if (campaignWarnings.includes("blank-category")) addWarning(warnings, "warning", "blank-category", `Row ${rr} has no category.`);
      if (campaignWarnings.includes("blank-location")) addWarning(warnings, "warning", "blank-location", `Row ${rr} ("${campaignName}") has no location.`);
      if (campaignWarnings.includes("no-amount")) addWarning(warnings, "warning", "no-amount", `Row ${rr} ("${campaignName}") has neither % Budget nor Amount.`);
      if (campaignWarnings.includes("placeholder-row")) addWarning(warnings, "info", "placeholder-row", `Row ${rr} is a placeholder: "${campaignName}".`);

      seen.set(campaignName, (seen.get(campaignName) ?? 0) + 1);
      dealer.campaigns.push({
        sheetRow: rr,
        name: campaignName,
        category,
        location,
        type,
        percentBudget: percent,
        override,
        amount,
        effectivePercent: effective,
        warnings: campaignWarnings,
      });
    }

    if (!totalRow) addWarning(warnings, "warning", "no-total-row", 'No "TOTAL" row found below the campaign table.');
    else {
      dealer.sheetTotal = {
        percentBudget: num(cellValue(totalRow.getCell(header["% Budget"]), { numericFormula: true })),
        amount: num(cellValue(totalRow.getCell(header["Amount"]), { numericFormula: true })),
      };
    }

    for (const [campaignName, count] of seen) {
      if (campaignName && count > 1) addWarning(warnings, "warning", "duplicate-campaign", `Campaign name "${campaignName}" appears ${count} times.`);
    }
    if (overrides > 0) addWarning(warnings, "info", "overrides", `${overrides} campaign row(s) use a $ Override.`);

    const sumPct = dealer.campaigns.reduce((s, c) => s + (c.percentBudget ?? 0), 0);
    const sumAmount = dealer.campaigns.reduce((s, c) => s + (c.amount ?? 0), 0);
    const budget = dealer.sheetBudget ?? 0;
    if (dealer.campaigns.length > 0 && budget > 0) {
      if (Math.abs(sumPct - 1) > PCT_TOLERANCE) addWarning(warnings, "warning", "percent-not-100", `% Budget adds up to ${round2(sumPct * 100)}% instead of 100%.`);
      if (Math.abs(sumAmount - budget) > AMOUNT_TOLERANCE) addWarning(warnings, "warning", "amount-differs-budget", `Campaign amounts add up to ${round2(sumAmount)} but the Monthly Budget is ${budget}.`);
    }

    dealers.push(dealer);
  }

  // ---- roster-level checks
  const countBy = (key) => {
    const m = new Map();
    for (const d of dealers) if (d[key]) m.set(d[key], [...(m.get(d[key]) ?? []), d]);
    return m;
  };
  for (const [id, list] of countBy("googleAdsId")) {
    if (list.length > 1) {
      for (const d of list) addWarning(d.warnings, "info", "duplicate-ads-id", `Google Ads ID ${id} is shared with: ${list.filter((x) => x !== d).map((x) => x.name).join(", ")}.`);
      addWarning(rosterWarnings, "info", "duplicate-ads-id", `Google Ads ID ${id} is used by ${list.length} dealers: ${list.map((x) => x.name).join(", ")}.`);
    }
  }
  for (const [id, list] of countBy("ga4PropertyId")) {
    if (list.length > 1) {
      for (const d of list) addWarning(d.warnings, "info", "duplicate-ga4-id", `GA4 Property ID ${id} is shared with: ${list.filter((x) => x !== d).map((x) => x.name).join(", ")}.`);
      addWarning(rosterWarnings, "info", "duplicate-ga4-id", `GA4 Property ID ${id} is used by ${list.length} dealers: ${list.map((x) => x.name).join(", ")}.`);
    }
  }
  for (const d of dealers) {
    if (!d.ga4PropertyId || !/^\d+$/.test(d.ga4PropertyId)) {
      addWarning(d.warnings, "info", "missing-ga4-id", `GA4 Property ID is ${d.ga4PropertyId ? `"${d.ga4PropertyId}"` : "empty"}.`);
    }
  }

  const unusedSheets = wb.worksheets.map((w) => w.name).filter((n) => ![ROSTER_SHEET, CATEGORY_SHEET].includes(n) && !usedSheets.has(n));
  if (unusedSheets.length) addWarning(rosterWarnings, "warning", "unused-sheet", `Dealer sheet(s) not referenced by the roster: ${unusedSheets.join(", ")}`);

  const snapshot = {
    meta: {
      source: basename(source),
      dealerCount: dealers.length,
      campaignCount: dealers.reduce((s, d) => s + d.campaigns.length, 0),
      sheetCount: wb.worksheets.length,
    },
    categories,
    rosterWarnings,
    dealers,
  };

  mkdirSync(dirname(OUT_JSON), { recursive: true });
  writeFileSync(OUT_JSON, `${JSON.stringify(snapshot, null, 1)}\n`, "utf8");
  writeFileSync(OUT_REPORT, buildReport(snapshot), "utf8");

  const warningCount = dealers.reduce((s, d) => s + d.warnings.filter((w) => w.severity === "warning").length, 0);
  console.log(`Imported ${dealers.length} dealers, ${snapshot.meta.campaignCount} campaign rows (${warningCount} warnings).`);
  console.log(`  ${OUT_JSON}\n  ${OUT_REPORT}`);
}

function buildReport(snapshot) {
  const { dealers, meta, rosterWarnings } = snapshot;
  const lines = [];
  const total = dealers.reduce((s, d) => s + (d.monthlyBudget ?? 0), 0);
  lines.push("# Budget Sheet import report", "");
  lines.push("> Generated by `npm run import:budget`. Git-ignored: it names real dealers and Google Ads / GA4 IDs.", "");
  lines.push(`- Source workbook: \`${meta.source}\` (${meta.sheetCount} sheets)`);
  lines.push(`- Dealers: ${meta.dealerCount} · campaign rows imported: ${meta.campaignCount} · sum of monthly budgets: ${total}`, "");
  const bySeverity = (s) => dealers.filter((d) => d.warnings.some((w) => w.severity === s));
  lines.push(`## Warnings (${bySeverity("warning").length} dealers)`, "");
  for (const d of bySeverity("warning")) {
    lines.push(`### ${d.name}`);
    for (const w of d.warnings.filter((x) => x.severity === "warning")) lines.push(`- [${w.code}] ${w.message}`);
    lines.push("");
  }
  lines.push(`## Information (${bySeverity("info").length} dealers)`, "");
  for (const d of bySeverity("info")) {
    lines.push(`### ${d.name}`);
    for (const w of d.warnings.filter((x) => x.severity === "info")) lines.push(`- [${w.code}] ${w.message}`);
    lines.push("");
  }
  if (rosterWarnings.length) {
    lines.push("## Roster-level notes", "");
    for (const w of rosterWarnings) lines.push(`- [${w.code}] ${w.message}`);
    lines.push("");
  }
  return `${lines.join("\n")}\n`;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
