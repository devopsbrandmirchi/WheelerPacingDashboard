/**
 * Deterministic fixture generator for the Wheeler Search Pacing Dashboard.
 *
 * Phase 1 uses LOCAL FIXTURE DATA ONLY. This script builds a consistent campaign-level
 * data set (1,644 campaigns / 112 accounts) whose aggregates reproduce the numbers visible
 * in the reference screenshots:
 *   - the seven account rows visible in the Pacing screenshot (exact spend / clicks / impr. / conv.)
 *   - every category row of the By Category screenshot (exact campaigns / budget / spend / clicks / ...)
 *   - dashboard-level KPIs (104 accounts, $3,97,810 budgets, $2,09,281 spend, 45/50/9 pacing split)
 *
 * Method: campaign values are seeded random weights, rescaled with iterative proportional fitting
 * (IPF) so that category totals and the known account totals both match, then quantised with
 * largest-remainder rounding so the displayed integers are exact.
 *
 * Run:  node scripts/generate-fixtures.mjs
 * Output: src/modules/pacing/fixtures/{accounts,campaigns}.json
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, "..", "src", "modules", "pacing", "fixtures");

// ---------------------------------------------------------------- PRNG
function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261220);
const randn = () => {
  let u = 0;
  let v = 0;
  while (!u) u = rnd();
  while (!v) v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
const logn = (s) => Math.exp(randn() * s);
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function weightedIndex(weights) {
  const total = weights.reduce((s, w) => s + w, 0);
  let r = rnd() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return weights.length - 1;
}

// ---------------------------------------------------------------- reference constants
const DAYS_ELAPSED = 19; // Dec 1 - Dec 19
const DAYS_IN_MONTH = 31;
const EXPECTED_SHARE = DAYS_ELAPSED / DAYS_IN_MONTH;

const TARGET_TOTAL_BUDGET = 397810; // "SUM OF MONTHLY BUDGETS"
const TARGET_ACCOUNT_COUNT_BUDGETED = 104; // "ACCOUNTS (ACTIVE + PAUSED)"
const TOTAL_ACCOUNTS = 112;

// Seven account rows visible in the Pacing screenshot (cur / compare).
const KNOWN_ACCOUNTS = [
  { name: "The RV Store", manager: "Kavita", category: "RV", state: "Florida", budget: 7000, spend: 6119, spendCmp: 10605, clicks: 9682, clicksCmp: 19222, impressions: 416104, impressionsCmp: 816311, conversions: 3001.7, conversionsCmp: 8430.1, lastDaySpend: 284, lastDayCpc: 0.6 },
  { name: "Johnston RV", manager: "Ishika", category: "RV", state: "Oklahoma", budget: 3000, spend: 2414, spendCmp: 4105, clicks: 2856, clicksCmp: 5477, impressions: 130713, impressionsCmp: 275420, conversions: 582.8, conversionsCmp: 1283.7, lastDaySpend: 76, lastDayCpc: 0.7 },
  { name: "Airstream Of Arkansas - Moix", manager: "Shalini", category: "RV", state: "Arkansas", budget: 2900, spend: 2320, spendCmp: 4256, clicks: 1060, clicksCmp: 2145, impressions: 36466, impressionsCmp: 81522, conversions: 1494.7, conversionsCmp: 2818.6, lastDaySpend: 103, lastDayCpc: 2.35 },
  { name: "Navigant HD - Texoma Harley Davidson", manager: "Ishika", category: "Harley-Davidson", state: "Texas", budget: 1900, spend: 1382, spendCmp: 1803, clicks: 1019, clicksCmp: 1691, impressions: 35203, impressionsCmp: 42439, conversions: 1624.9, conversionsCmp: 3026.9, lastDaySpend: 138, lastDayCpc: 2.12 },
  { name: "Gainesville Harley-Davidson", manager: "Ishika", category: "Harley-Davidson", state: "Texas", budget: 2400, spend: 1716, spendCmp: 2268, clicks: 809, clicksCmp: 1732, impressions: 12888, impressionsCmp: 27924, conversions: 1269, conversionsCmp: 2812.4, lastDaySpend: 144, lastDayCpc: 2.06 },
  { name: "4Zs RVs", manager: "Kavita", category: "RV", state: "Utah", budget: 1000, spend: 701, spendCmp: 1309, clicks: 630, clicksCmp: 1451, impressions: 5276, impressionsCmp: 32537, conversions: 0.3, conversionsCmp: 156.7, lastDaySpend: 55, lastDayCpc: 1.15 },
  { name: "Epic Cottonwood", manager: "Shreya", category: "Powersports", state: "Arizona", budget: 1000, spend: 684, spendCmp: 948, clicks: 1278, clicksCmp: 1678, impressions: 50818, impressionsCmp: 53768, conversions: 2239.7, conversionsCmp: 3331.3, lastDaySpend: 20, lastDayCpc: 0.58 },
];

// Category rows visible in the By Category screenshots.
// lastDayCpc -> last-day clicks = round(lastDaySpend / lastDayCpc)
/** last-day spend is stored in cents so that spend / clicks displays exactly the CPC visible in the reference */
function lastDay(spend, cpc) {
  const base = Math.round(spend / cpc);
  for (let d = 0; d < 50; d++) {
    for (const clicks of [base + d, base - d]) {
      const cents = Math.round(clicks * cpc * 100) / 100;
      if (clicks > 0 && Math.round(cents) === spend) return { clicks, spend: cents };
    }
  }
  return { clicks: base, spend };
}
const C = (name, campaigns, budget, spend, spendCmp, clicks, clicksCmp, impressions, impressionsCmp, conversions, conversionsCmp, lastDaySpend, lastDayCpc) => ({
  name, campaigns, budget, spend, spendCmp, clicks, clicksCmp, impressions, impressionsCmp, conversions, conversionsCmp,
  lastDaySpend: lastDay(lastDaySpend, lastDayCpc).spend,
  lastDayClicks: lastDay(lastDaySpend, lastDayCpc).clicks,
});
const KNOWN_CATEGORIES = [
  C("Make/Manufacturer", 484, 154112, 69588, 128405, 44591, 84808, 575013, 1129213, 70600.4, 141731.7, 4325, 1.48),
  C("Dealer/Generic", 138, 64162, 34567, 64955, 36144, 69644, 484554, 917908, 77477.2, 137766.7, 1890, 1.01),
  C("Type New", 146, 45509, 24348, 45248, 20620, 39310, 342157, 641496, 33280.2, 69599.2, 1475, 1.26),
  // Row 4 of the screenshot is cut off by the sticky header: only its right half is legible.
  C("VLA", 190, 30414, 16591, 30150, 46303, 85900, 3279813, 6060000, 92441.2, 165000, 1160, 0.36),
  C("Brand", 119, 12558, 7014, 12178, 23137, 42816, 75569, 141135, 85719.5, 171915.6, 331, 0.25),
  C("Dynamic New", 39, 8403, 4187, 7707, 2902, 5811, 31144, 60995, 5694.1, 12024.5, 271, 1.55),
  C("Generic", 9, 4616, 2072, 5730, 1233, 3277, 21605, 57944, 2233.6, 4373.1, 253, 2.81),
  C("Specials/Offers", 32, 2717, 1830, 1783, 1333, 1381, 13816, 13991, 3676, 5981.4, 114, 1.4),
  C("Dynamic Used", 23, 1992, 1223, 1738, 736, 1096, 10566, 16384, 1115.9, 2425.3, 47, 1.88),
  C("Type Used", 21, 1336, 1020, 2301, 691, 1413, 8617, 17677, 118.1, 382.2, 41, 1.52),
  C("Competitor", 12, 869, 516, 448, 222, 238, 3492, 4075, 122.6, 247.6, 26, 2.35),
  C("Consignment", 10, 1431, 402, 1448, 118, 618, 1997, 10842, 189.7, 385.9, 16, 3.92),
  C("RV Financing", 4, 415, 157, 233, 75, 109, 456, 682, 548.7, 811.6, 4, 2.23),
  C("(none)", 2, 0, 22, 0, 20, 0, 244, 0, 20, 0, 7, 0.99),
];
const TOTAL_ROW = C("Total", 1644, 414936, 209281, 378678, 276483, 503503, 8801554, 15121118, 480960.6, 847490.6, 12678, 0.7);

// Four more categories sit in the rows hidden behind the sticky header (18 categories in total).
const HIDDEN = [
  { name: "Shopping", campaignShare: 0.36, budgetWeight: 21212, spend: 14000, w: 0.34 },
  { name: "PMax", campaignShare: 0.29, budgetWeight: 19833, spend: 11900, w: 0.28 },
  { name: "Demand Gen", campaignShare: 0.2, budgetWeight: 17545, spend: 10200, w: 0.22 },
  { name: "Local/Smart", campaignShare: 0.15, budgetWeight: 16628, spend: 9644, w: 0.16 },
];

function buildCategoryTargets() {
  const cats = KNOWN_CATEGORIES.map((c) => ({ ...c }));
  const sum = (k) => cats.reduce((s, c) => s + c[k], 0);
  const resid = (k) => TOTAL_ROW[k] - sum(k);
  const residCampaigns = resid("campaigns");
  const residBudget = resid("budget");
  const residSpend = resid("spend");
  if (HIDDEN.reduce((s, h) => s + h.spend, 0) !== residSpend) throw new Error(`hidden spend must equal ${residSpend}`);
  const budgetW = HIDDEN.reduce((s, h) => s + h.budgetWeight, 0);
  let campaignsLeft = residCampaigns;
  const hidden = HIDDEN.map((h, i) => {
    const campaigns = i === HIDDEN.length - 1 ? campaignsLeft : Math.round(residCampaigns * h.campaignShare);
    campaignsLeft -= campaigns;
    return { name: h.name, campaigns, budget: Math.round((residBudget * h.budgetWeight) / budgetW), spend: h.spend, w: h.w };
  });
  // fix rounding drift on budget
  hidden[hidden.length - 1].budget += residBudget - hidden.reduce((s, h) => s + h.budget, 0);
  const share = (k, unit) => {
    const total = resid(k);
    let left = Math.round(total / unit);
    return hidden.map((h, i) => {
      const v = i === hidden.length - 1 ? left : Math.round((total * h.w) / unit);
      left -= v;
      return v * unit;
    });
  };
  const keys = [["spendCmp", 1], ["clicks", 1], ["clicksCmp", 1], ["impressions", 1], ["impressionsCmp", 1], ["conversions", 0.1], ["conversionsCmp", 0.1], ["lastDaySpend", 1], ["lastDayClicks", 1]];
  const shares = Object.fromEntries(keys.map(([k, u]) => [k, share(k, u)]));
  const hiddenFull = hidden.map((h, i) => {
    const o = { name: h.name, campaigns: h.campaigns, budget: h.budget, spend: h.spend };
    for (const [k] of keys) o[k] = Math.round(shares[k][i] * 10) / 10;
    return o;
  });
  const all = [...cats, ...hiddenFull];
  // total check
  for (const k of ["campaigns", "budget", "spend", "spendCmp", "clicks", "clicksCmp", "impressions", "impressionsCmp", "lastDaySpend", "lastDayClicks"]) {
    const s = all.reduce((a, c) => a + c[k], 0);
    const target = k === "lastDayClicks" ? s : TOTAL_ROW[k];
    if (Math.abs(s - target) > 0.5) throw new Error(`category total mismatch for ${k}: ${s} vs ${target}`);
  }
  if (all.length !== 18) throw new Error("expected 18 categories");
  return all;
}

// ---------------------------------------------------------------- accounts
const MANAGERS = ["Kavita", "Ishika", "Shalini", "Shreya", "Tanvi"];
const STATES = ["Texas", "Florida", "Georgia", "Oklahoma", "Tennessee", "Missouri", "Ohio", "Colorado", "Arizona", "Utah", "North Carolina", "Arkansas"];
const PREFIXES = ["Lakeside", "Summit", "Heritage", "Prairie", "Sunset", "Blue Ridge", "Great Plains", "Gulf Coast", "Red Rock", "Timber Creek", "Silver State", "Cypress", "Maple Valley", "Iron Horse", "Lone Star", "Smoky Mountain", "Big Sky", "High Country", "Bayou", "Pinecrest", "Cedar Point", "Riverbend", "Copper Canyon", "Ozark", "Northstar", "Coastal", "Heartland", "Wagon Wheel", "Evergreen", "Canyon Creek", "Magnolia", "Twin Lakes", "Frontier", "Patriot", "Liberty", "Mountain View", "Valley Forge", "Rocky Top", "Palmetto", "Bluegrass"];
const TYPES = [
  ["RV Center", "RV"], ["RV Sales", "RV"], ["RV Superstore", "RV"], ["Camper Corral", "RV"], ["Trailer World", "Trailers"],
  ["Harley-Davidson", "Harley-Davidson"], ["Powersports", "Powersports"], ["Motorsports", "Powersports"], ["Marine", "Marine"], ["Cycle Center", "Powersports"],
];

function buildAccounts() {
  const accounts = KNOWN_ACCOUNTS.map((k) => ({ name: k.name, manager: k.manager, accountCategory: k.category, location: k.state, known: k }));
  const combos = shuffle(PREFIXES.flatMap((p) => TYPES.map((t) => ({ p, t }))));
  let ci = 0;
  while (accounts.length < TOTAL_ACCOUNTS) {
    const { p, t } = combos[ci++];
    const name = `${p} ${t[0]}`;
    if (accounts.some((a) => a.name === name)) continue;
    accounts.push({ name, manager: pick(MANAGERS), accountCategory: t[1], location: pick(STATES) });
  }
  accounts.forEach((a, i) => {
    a.id = `A${String(i + 1).padStart(3, "0")}`;
  });
  return accounts;
}

// ---------------------------------------------------------------- campaigns
const CAMPAIGN_DETAILS = {
  "Make/Manufacturer": ["Winnebago", "Thor", "Forest River", "Jayco", "Keystone", "Grand Design", "Airstream", "Heartland", "Coachmen", "Tiffin", "Harley", "Indian", "Can-Am", "Polaris"],
  "Dealer/Generic": ["Near Me", "Dealer", "Local", "Dealership"],
  "Type New": ["Travel Trailer", "Fifth Wheel", "Class A", "Class C", "Toy Hauler", "Touring", "Cruiser"],
  VLA: ["Inventory", "Feed", "Vehicle Ads"],
  Brand: ["Brand", "Brand Exact", "Brand + Location"],
  "Dynamic New": ["DSA New", "Dynamic New Inventory"],
  Generic: ["Generic"],
  "Specials/Offers": ["Specials", "Offers", "Clearance"],
  "Dynamic Used": ["DSA Used", "Dynamic Used Inventory"],
  "Type Used": ["Used Travel Trailer", "Used Fifth Wheel", "Used Motorcycle"],
  Competitor: ["Competitor"],
  Consignment: ["Consignment", "Sell Your RV"],
  "RV Financing": ["Financing"],
  "(none)": ["Misc"],
  Shopping: ["Shopping", "Shopping Smart"],
  PMax: ["PMax", "PMax Inventory"],
  "Demand Gen": ["Demand Gen", "Demand Gen Remarketing"],
  "Local/Smart": ["Local", "Smart Local"],
};

function main() {
  const catTargets = buildCategoryTargets();
  const accounts = buildAccounts();
  const known = new Map(accounts.filter((a) => a.known).map((a) => [a.id, a.known]));

  // --- who is "removed" / no budget (8 accounts, free ones only)
  const freeIds = accounts.filter((a) => !a.known).map((a) => a.id);
  const removedIds = new Set(shuffle(freeIds).slice(0, TOTAL_ACCOUNTS - TARGET_ACCOUNT_COUNT_BUDGETED));

  // --- account weights (campaign counts / spend weights)
  const accWeight = new Map(accounts.map((a) => [a.id, a.known ? 1.4 : logn(0.65)]));

  // --- distribute campaigns of each category across accounts
  const campaigns = [];
  for (const cat of catTargets) {
    for (let i = 0; i < cat.campaigns; i++) {
      const idx = weightedIndex(accounts.map((a) => accWeight.get(a.id) * (removedIds.has(a.id) ? 0.3 : 1)));
      campaigns.push({ accountId: accounts[idx].id, category: cat.name });
    }
  }
  // make sure every account has enough campaigns (known accounts get >= 10, everyone else >= 2)
  const countsBy = () => {
    const m = new Map(accounts.map((a) => [a.id, []]));
    campaigns.forEach((c, i) => m.get(c.accountId).push(i));
    return m;
  };
  for (let guard = 0; guard < 5000; guard++) {
    const m = countsBy();
    const needy = accounts.find((a) => m.get(a.id).length < (a.known ? 10 : 2));
    if (!needy) break;
    // steal from the account with the most campaigns, preferring a category the needy account lacks
    const donor = [...m.entries()].sort((x, y) => y[1].length - x[1].length)[0];
    const has = new Set(m.get(needy.id).map((i) => campaigns[i].category));
    const candidates = donor[1].filter((i) => !has.has(campaigns[i].category));
    const take = (candidates.length ? candidates : donor[1])[Math.floor(rnd() * (candidates.length || donor[1].length))];
    campaigns[take].accountId = needy.id;
  }
  // shuffle order, assign ids / base weights
  const accIndex = new Map(accounts.map((a) => [a.id, a]));
  const camps = shuffle(campaigns).map((c, i) => {
    const acc = accIndex.get(c.accountId);
    return {
      id: `C${String(i + 1).padStart(4, "0")}`,
      accountId: c.accountId,
      category: c.category,
      location: acc.location,
      w: logn(0.95) * (removedIds.has(c.accountId) ? 0.08 : 1),
    };
  });

  // --- metrics via IPF
  const catIndex = new Map(catTargets.map((c) => [c.name, c]));
  const catGroups = new Map(catTargets.map((c) => [c.name, []]));
  camps.forEach((c, i) => catGroups.get(c.category).push(i));
  const accGroups = new Map();
  camps.forEach((c, i) => {
    if (!accGroups.has(c.accountId)) accGroups.set(c.accountId, []);
    accGroups.get(c.accountId).push(i);
  });

  const METRICS = [
    { key: "budget", unit: 1, acc: null },
    { key: "spend", unit: 0.01, acc: "spend" },
    { key: "spendCmp", unit: 0.01, acc: "spendCmp" },
    { key: "clicks", unit: 1, acc: "clicks" },
    { key: "clicksCmp", unit: 1, acc: "clicksCmp" },
    { key: "impressions", unit: 1, acc: "impressions" },
    { key: "impressionsCmp", unit: 1, acc: "impressionsCmp" },
    { key: "conversions", unit: 0.1, acc: "conversions" },
    { key: "conversionsCmp", unit: 0.1, acc: "conversionsCmp" },
    { key: "lastDaySpend", unit: 0.01, acc: "lastDaySpend" },
    { key: "lastDayClicks", unit: 1, acc: "lastDayClicks" },
  ];
  const accTarget = (k, key) => {
    if (key === "lastDayClicks") return lastDay(k.lastDaySpend, k.lastDayCpc).clicks;
    if (key === "lastDaySpend") return lastDay(k.lastDaySpend, k.lastDayCpc).spend;
    return k[key];
  };

  for (const metric of METRICS) {
    const v = camps.map((c) => c.w * logn(0.25));
    const T = (name) => catIndex.get(name)[metric.key === "lastDayClicks" ? "lastDayClicks" : metric.key];
    const scaleGroup = (idxs, target) => {
      const s = idxs.reduce((a, i) => a + v[i], 0);
      if (target === 0) idxs.forEach((i) => (v[i] = 0));
      else if (s === 0) idxs.forEach((i) => (v[i] = target / idxs.length));
      else idxs.forEach((i) => (v[i] *= target / s));
    };
    const noneNoBudget = metric.key === "budget";
    for (let it = 0; it < 400; it++) {
      if (metric.acc) {
        for (const [id, k] of known) scaleGroup(accGroups.get(id), accTarget(k, metric.acc));
      }
      for (const [name, idxs] of catGroups) {
        if (noneNoBudget && name === "(none)") continue;
        scaleGroup(idxs, T(name));
      }
    }
    if (noneNoBudget) catGroups.get("(none)").forEach((i) => (v[i] = 0));
    // check convergence on known accounts
    if (metric.acc) {
      for (const [id, k] of known) {
        const s = accGroups.get(id).reduce((a, i) => a + v[i], 0);
        const t = accTarget(k, metric.acc);
        if (t > 0 && Math.abs(s - t) / t > 1e-3) throw new Error(`IPF failed ${metric.key} ${id}: ${s} vs ${t}`);
      }
    }
    // quantise per category with largest remainder
    const q = new Array(camps.length).fill(0);
    for (const [name, idxs] of catGroups) {
      const target = Math.round(T(name) / metric.unit);
      if (noneNoBudget && name === "(none)") continue;
      const raw = idxs.map((i) => v[i] / metric.unit);
      const floor = raw.map(Math.floor);
      let rem = target - floor.reduce((a, b) => a + b, 0);
      const order = raw.map((r, j) => [r - floor[j], j]).sort((a, b) => b[0] - a[0]);
      for (let j = 0; rem > 0; j = (j + 1) % order.length, rem--) floor[order[j][1]]++;
      for (let j = 0; rem < 0; j = (j + 1) % order.length) {
        if (floor[order[order.length - 1 - j][1]] > 0) {
          floor[order[order.length - 1 - j][1]]--;
          rem++;
        }
      }
      idxs.forEach((i, j) => (q[i] = floor[j]));
    }
    // fix known account deficits with paired moves against free accounts in the same category
    if (metric.acc) {
      for (const [id, k] of known) {
        let guard = 0;
        for (;;) {
          const idxs = accGroups.get(id);
          const d = Math.round(accTarget(k, metric.acc) / metric.unit) - idxs.reduce((a, i) => a + q[i], 0);
          if (d === 0) break;
          if (++guard > 2e5) throw new Error(`deficit fix failed ${metric.key} ${id}`);
          const step = d > 0 ? 1 : -1;
          const i = idxs[Math.floor(rnd() * idxs.length)];
          if (step < 0 && q[i] <= 0) continue;
          const partners = catGroups.get(camps[i].category).filter((j) => !known.has(camps[j].accountId) && (step > 0 ? q[j] > 0 : true));
          if (!partners.length) continue;
          const j = partners[Math.floor(rnd() * partners.length)];
          q[i] += step;
          q[j] -= step;
        }
      }
    }
    camps.forEach((c, i) => {
      c[metric.key] = Math.round(q[i]) * metric.unit;
      c[metric.key] = Math.round(c[metric.key] * 100) / 100;
    });
  }
  // (none) campaigns have no budget on file
  camps.forEach((c) => {
    c.budget = c.category === "(none)" ? null : c.budget;
  });

  // --- campaign names
  const shortName = (n) => n.replace(/ (RV Center|RV Sales|RV Superstore|Camper Corral|Trailer World|Harley-Davidson|Powersports|Motorsports|Marine|Cycle Center)$/, "");
  const counter = new Map();
  camps.sort((a, b) => a.accountId.localeCompare(b.accountId) || a.category.localeCompare(b.category));
  camps.forEach((c) => {
    const acc = accIndex.get(c.accountId);
    const key = `${c.accountId}|${c.category}`;
    const n = (counter.get(key) ?? 0) + 1;
    counter.set(key, n);
    const detail = CAMPAIGN_DETAILS[c.category][(n - 1) % CAMPAIGN_DETAILS[c.category].length];
    c.name = `${shortName(acc.name)} | ${c.category} | ${detail}${n > CAMPAIGN_DETAILS[c.category].length ? ` ${Math.ceil(n / CAMPAIGN_DETAILS[c.category].length)}` : ""}`;
  });
  camps.forEach((c, i) => {
    c.id = `C${String(i + 1).padStart(4, "0")}`;
  });

  // --- account budgets
  const accSpend = new Map();
  camps.forEach((c) => accSpend.set(c.accountId, (accSpend.get(c.accountId) ?? 0) + c.spend));
  const freeBudgeted = accounts.filter((a) => !a.known && !removedIds.has(a.id));
  const knownBudgetSum = KNOWN_ACCOUNTS.reduce((s, k) => s + k.budget, 0);
  const targetFree = TARGET_TOTAL_BUDGET - knownBudgetSum;

  const RANGES = { green: [88, 106], amber: [32, 80] };
  const ABOVE = [110.7, 111.2];
  let best = null;
  for (let attempt = 0; attempt < 6000; attempt++) {
    const classes = shuffle([...Array(45).fill("green"), ...Array(50).fill("amber"), "above", "above"]);
    const u = freeBudgeted.map(() => rnd());
    const budgetsFor = (lambda) =>
      freeBudgeted.map((a, i) => {
        const cl = classes[i];
        let pace;
        if (cl === "above") pace = ABOVE[0] + (ABOVE[1] - ABOVE[0]) * u[i];
        else {
          const [lo, hi] = RANGES[cl];
          pace = lo + (hi - lo) * Math.min(1, Math.max(0, u[i] + lambda));
        }
        return accSpend.get(a.id) / ((pace / 100) * EXPECTED_SHARE);
      });
    const sumFor = (l) => budgetsFor(l).reduce((s, b) => s + b, 0);
    if (sumFor(-1) < targetFree || sumFor(1) > targetFree) continue;
    let lo = -1;
    let hi = 1;
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (sumFor(mid) > targetFree) lo = mid;
      else hi = mid;
    }
    const lambda = (lo + hi) / 2;
    if (!best || Math.abs(lambda) < Math.abs(best.lambda)) best = { lambda, classes, budgets: budgetsFor(lambda), u };
    if (Math.abs(lambda) < 0.08) break;
  }
  if (!best) throw new Error("could not find feasible budget assignment; adjust seed / ranges");
  // round to $50 (min $100), then fix remainder with the largest accounts
  const paceOf = (i, b) => Math.round((accSpend.get(freeBudgeted[i].id) / (b * EXPECTED_SHARE)) * 100);
  const classOf = (p) => (p > 110 ? "above" : p >= 85 ? "green" : "amber");
  const budgets = best.budgets.map((b, i) => {
    const unit = best.classes[i] === "above" ? 10 : 50;
    let v = Math.max(100, Math.round(b / unit) * unit);
    const rank = { amber: 0, green: 1, above: 2 };
    for (let g = 0; g < 400 && classOf(paceOf(i, v)) !== best.classes[i]; g++) {
      // nudge the budget until the account sits in its intended pacing class:
      // pacing too high -> raise budget, pacing too low -> lower budget
      v += (rank[classOf(paceOf(i, v))] > rank[best.classes[i]] ? 1 : -1) * unit;
    }
    return v;
  });
  let diff = targetFree - budgets.reduce((s, b) => s + b, 0);
  const order = budgets.map((b, i) => [b, i]).sort((x, y) => y[0] - x[0]).map((x) => x[1]).filter((i) => best.classes[i] !== "above");
  let oi = 0;
  while (Math.abs(diff) >= 50) {
    const i = order[oi++ % 15];
    const step = diff > 0 ? 50 : -50;
    const nb = budgets[i] + step;
    if (classOf(paceOf(i, nb)) !== best.classes[i]) continue;
    budgets[i] = nb;
    diff -= step;
  }
  budgets[order[0]] += diff; // final <50 remainder (multiple of 10)

  const accountBudget = new Map();
  KNOWN_ACCOUNTS.forEach((k) => accountBudget.set(accounts.find((a) => a.name === k.name).id, k.budget));
  freeBudgeted.forEach((a, i) => accountBudget.set(a.id, budgets[i]));

  // paused accounts: some budgeted, non-known accounts
  const pausedIds = new Set(shuffle(freeBudgeted.map((a) => a.id)).slice(0, 9));

  const accountsOut = accounts.map((a) => ({
    id: a.id,
    name: a.name,
    manager: a.manager,
    accountCategory: a.accountCategory,
    location: a.location,
    status: removedIds.has(a.id) ? "removed" : pausedIds.has(a.id) ? "paused" : "active",
    monthlyBudget: accountBudget.get(a.id) ?? null,
  }));

  // --- verification
  const sumBudget = accountsOut.reduce((s, a) => s + (a.monthlyBudget ?? 0), 0);
  if (sumBudget !== TARGET_TOTAL_BUDGET) throw new Error(`budget sum ${sumBudget}`);
  const classCount = { green: 0, amber: 0, above: 0 };
  for (const a of accountsOut) {
    if (a.monthlyBudget == null || a.status === "removed") continue;
    const p = Math.round((accSpend.get(a.id) / (a.monthlyBudget * EXPECTED_SHARE)) * 100);
    if (p > 110) classCount.above++;
    else if (p >= 85) classCount.green++;
    else classCount.amber++;
  }
  console.log("pacing class counts", classCount);
  if (classCount.green !== 45 || classCount.amber !== 50 || classCount.above !== 9) throw new Error("class counts mismatch");

  // the seven reference accounts must come first when sorted by pacing desc
  const paces = accountsOut
    .filter((a) => a.monthlyBudget != null && a.status !== "removed")
    .map((a) => ({ name: a.name, p: accSpend.get(a.id) / (a.monthlyBudget * EXPECTED_SHARE) }))
    .sort((x, y) => y.p - x.p);
  console.log("top pacing", paces.slice(0, 10).map((x) => `${x.name} ${(x.p * 100).toFixed(1)}`));

  // total spend
  const totalSpend = camps.reduce((s, c) => s + c.spend, 0);
  console.log("total spend", totalSpend.toFixed(2), "campaigns", camps.length);

  const campaignsOut = camps.map((c) => ({
    id: c.id,
    accountId: c.accountId,
    name: c.name,
    category: c.category,
    location: c.location,
    budget: c.budget,
    spend: c.spend,
    spendCmp: c.spendCmp,
    clicks: c.clicks,
    clicksCmp: c.clicksCmp,
    impressions: c.impressions,
    impressionsCmp: c.impressionsCmp,
    conversions: c.conversions,
    conversionsCmp: c.conversionsCmp,
    lastDaySpend: c.lastDaySpend,
    lastDayClicks: c.lastDayClicks,
  }));

  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, "accounts.json"), JSON.stringify(accountsOut));
  fs.writeFileSync(path.join(OUT, "campaigns.json"), JSON.stringify(campaignsOut));
  console.log("written", accountsOut.length, "accounts,", campaignsOut.length, "campaigns");
}

main();
