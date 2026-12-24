/**
 * RFC 4180 CSV reader. Columns are keyed by header name; unknown extra columns are kept.
 * Every field stays a string so Google Ads IDs are never coerced to numbers.
 */

/**
 * @param {string} text
 * @returns {string[][]}
 */
export function parseCsvRecords(text) {
  const records = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      continue;
    }
    if (ch === ",") {
      row.push(field);
      field = "";
      continue;
    }
    if (ch === "\n") {
      row.push(field);
      records.push(row);
      row = [];
      field = "";
      continue;
    }
    if (ch === "\r") continue;
    field += ch;
  }
  if (inQuotes) throw new Error("CSV ended inside a quoted field");
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    records.push(row);
  }
  return records.filter((r) => r.length > 1 || (r.length === 1 && r[0] !== ""));
}

/**
 * @param {string} text
 * @returns {{ headers: string[], rows: Record<string, string>[] }}
 */
export function parseCsv(text) {
  const records = parseCsvRecords(text);
  if (records.length === 0) throw new Error("CSV has no header row");
  const headers = records[0];
  const rows = records.slice(1).map((values) => {
    /** @type {Record<string, string>} */
    const row = {};
    for (let i = 0; i < headers.length; i++) row[headers[i]] = values[i] ?? "";
    return row;
  });
  return { headers, rows };
}
