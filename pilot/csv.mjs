const fields = [
  "type", "reference", "client", "title", "category", "status", "startDate",
  "endDate", "owner", "notes", "sourceSheet",
];

const limits = {
  reference: 100, client: 160, title: 240, category: 100,
  status: 80, owner: 160, notes: 4000, sourceSheet: 160,
};

const aliases = new Map(Object.entries({
  type: "type", recordtype: "type", module: "type",
  eoiorrft: "type", eoirft: "type",
  reference: "reference", ref: "reference", refno: "reference",
  tenderno: "reference", opportunityno: "reference",
  client: "client", customer: "client", account: "client",
  title: "title", description: "title", projectname: "title",
  tendername: "title", scope: "title", category: "category", discipline: "category",
  status: "status", stage: "status", startdate: "startDate", start: "startDate",
  receiveddate: "startDate", enddate: "endDate", duedate: "endDate",
  due: "endDate", lastdate: "endDate", closingdate: "endDate",
  owner: "owner", responsible: "owner", assignee: "owner", notes: "notes",
  sourcesheet: "sourceSheet", sheet: "sourceSheet",
}));

const types = new Map(Object.entries({
  eoi: "EOI", expressionofinterest: "EOI",
  tender: "Tender", bid: "Tender", opportunity: "Tender",
  rft: "Tender", requestfortender: "Tender",
  project: "Project", projects: "Project",
}));

function token(value) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function referenceKey(value) {
  return value.trim().normalize("NFKC").toLowerCase();
}

function delimiters(text) {
  let quoted = false;
  let tabs = 0;
  let commas = 0;
  for (const ch of text) {
    if (ch === '"') quoted = !quoted;
    if (quoted) continue;
    if (ch === "\n") break;
    if (ch === "\t") tabs++;
    if (ch === ",") commas++;
  }
  return tabs > commas ? "\t" : ",";
}

function parseRows(text, delimiter) {
  const rows = [];
  let cells = [];
  let value = "";
  let quoted = false;
  let closed = false;
  let line = 1;
  let rowLine = 1;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        value += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
        closed = true;
      } else {
        value += ch;
        if (ch === "\n") line++;
      }
      continue;
    }

    if (ch === delimiter || ch === "\n") {
      cells.push(value);
      value = "";
      closed = false;
      if (ch === "\n") {
        if (cells.some((cell) => cell.trim())) rows.push({ line: rowLine, cells });
        if (rows.length > 2001) throw new Error("Import up to 2,000 records at a time.");
        cells = [];
        rowLine = ++line;
      }
    } else if (ch === '"' && !value && !closed) {
      quoted = true;
    } else if (ch === '"' || closed) {
      throw new Error(`Check the quotation marks on line ${line}.`);
    } else {
      value += ch;
    }
  }
  if (quoted) throw new Error(`Close the quoted cell that begins on line ${rowLine}.`);
  return rows;
}

function dateValue(value) {
  if (!value) return "";
  const local = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2}|\d{4})$/);
  if (local) {
    const [, day, month, year] = local;
    value = `${year.length === 2 ? `20${year}` : year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value
    ? value : null;
}

export function previewImport(text, existingReferences = [], { tenderOnly = false, statuses = null } = {}) {
  if (typeof text !== "string" || !text.trim()) throw new Error("Paste or upload a CSV or tab-separated export.");
  if (Buffer.byteLength(text) > 512 * 1024) throw new Error("Import files must be no larger than 512 KiB.");
  const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const [header, ...data] = parseRows(`${normalized}\n`, delimiters(normalized.trimStart()));
  const columns = (header?.cells || []).map((cell) => aliases.get(token(cell)));
  const supported = columns.filter(Boolean);
  if (new Set(supported).size !== supported.length) throw new Error("Remove duplicate column headings.");
  if (["type", "reference", "title"].some((field) => !columns.includes(field))) {
    throw new Error("Include type, reference, and title column headings.");
  }
  if (!data.length) throw new Error("Add at least one record below the column headings.");

  const stored = new Set(existingReferences.map(referenceKey));
  const seen = new Set();
  const records = [];
  const rows = data.map(({ line, cells }) => {
    const record = Object.fromEntries(fields.map((field) => [field, ""]));
    columns.forEach((field, index) => {
      if (field) record[field] = (cells[index] || "").trim();
    });
    const errors = [];
    if (cells.length > columns.length && cells.slice(columns.length).some((cell) => cell.trim())) {
      errors.push("More cells than column headings.");
    }
    record.type = types.get(token(record.type)) || "";
    if (!record.type) errors.push(tenderOnly ? "Type must be EOI or RFT (Tender)." : "Type must be EOI, RFT (Tender), or Project.");
    if (tenderOnly && record.type === "Project") errors.push("Projects are disabled in this workspace.");
    if (!record.reference) errors.push("Reference is required.");
    if (!record.title) errors.push("Title is required.");
    if (statuses) {
      const status = record.status
        ? statuses.find((option) => option.toLowerCase() === record.status.toLowerCase())
        : statuses.find((option) => option === (record.type === "Project" ? "Ongoing" : "Active")) || statuses[0];
      if (status) record.status = status;
      else errors.push("Choose a status from the workspace list.");
    } else record.status ||= "Open";
    for (const [field, limit] of Object.entries(limits)) {
      if (record[field].length > limit) errors.push(`${field} exceeds ${limit} characters.`);
      const invalidControls = field === "notes"
        ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/
        : /[\u0000-\u001F\u007F]/;
      if (invalidControls.test(record[field])) errors.push(`${field} contains an invalid character.`);
    }
    for (const field of ["startDate", "endDate"]) {
      record[field] = dateValue(record[field]);
      if (record[field] === null) errors.push(`${field} must be a valid date (YYYY-MM-DD or DD/MM/YYYY).`);
    }
    if (record.startDate && record.endDate && record.startDate > record.endDate) {
      errors.push("End date must be on or after start date.");
    }
    const key = referenceKey(record.reference);
    if (stored.has(key)) errors.push("Duplicate existing reference.");
    else if (seen.has(key)) errors.push("Duplicate reference in this import.");
    if (!errors.length) {
      seen.add(key);
      records.push(record);
    }
    return {
      line, reference: record.reference.slice(0, limits.reference),
      title: record.title.slice(0, limits.title), status: record.status.slice(0, limits.status), errors,
    };
  });
  return { rows, records, validCount: records.length, invalidCount: rows.length - records.length };
}

function escapeCell(value) {
  let text = String(value ?? "");
  if (/^(?:[\t\r\n]|\s*[=+@-])/.test(text.normalize("NFKC"))) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function exportRecords(records) {
  return [fields.join(","), ...records.map((record) => fields.map((field) => escapeCell(record[field])).join(","))]
    .join("\r\n") + "\r\n";
}
