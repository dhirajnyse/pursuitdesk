const $ = (id) => document.getElementById(id);
const recordForm = $("record-form");
const userForm = $("user-form");
const importForm = $("import-form");
const passwordForm = $("password-form");
const stages = ["EOI", "Tender", "Project"];
const stageLabels = { EOI: "Expressions of interest", Tender: "Tenders", Project: "Projects" };
const recordFields = ["type", "reference", "client", "title", "category", "status", "startDate", "endDate", "owner", "notes"];
let session = null;
let records = [];
let currentView = "pipeline";
let recordInForm = null;
let userInForm = null;
let previewedText = "";
let previewedImport = null;
let importRequest = 0;
let sessionRevision = 0;

function node(tag, content = "", className = "") {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = content;
  return element;
}

function message(id, text = "", kind = "") {
  const target = $(id);
  target.hidden = !text;
  target.textContent = text;
  target.dataset.kind = kind;
}

async function api(path, method = "GET", body) {
  const options = { method, credentials: "same-origin", headers: { Accept: "application/json" } };
  if (body !== undefined) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  const response = await fetch(path, options);
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && session) showLogin("Your session ended. Sign in again.");
    throw Object.assign(new Error(result?.error || "Unable to complete the request. Please try again."), { status: response.status });
  }
  return result;
}

async function whileBusy(button, action) {
  const dialog = button.closest("dialog");
  const alternatives = dialog ? [...dialog.querySelectorAll("[data-close]")] : [];
  const preventCancel = (event) => event.preventDefault();
  button.disabled = true;
  alternatives.forEach((control) => { control.disabled = true; });
  dialog?.addEventListener("cancel", preventCancel);
  try {
    await action();
  } finally {
    button.disabled = false;
    alternatives.forEach((control) => { control.disabled = false; });
    dialog?.removeEventListener("cancel", preventCancel);
  }
}

function showLogin(reason = "") {
  sessionRevision += 1;
  session = null;
  records = [];
  recordInForm = null;
  userInForm = null;
  resetImportPreview();
  $("import-file").value = "";
  $("import-text").value = "";
  recordForm.reset();
  userForm.reset();
  passwordForm.reset();
  recordForm.elements.namedItem("status").value = "Open";
  $("records-body").replaceChildren();
  $("users-body").replaceChildren();
  document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
  $("loading").hidden = true;
  $("workspace").hidden = true;
  $("sign-in").hidden = false;
  message("login-error", reason);
  $("login-form").reset();
  $("login-form").elements.namedItem("email").focus();
}

function showWorkspace(value) {
  sessionRevision += 1;
  session = value;
  $("loading").hidden = true;
  $("sign-in").hidden = true;
  $("workspace").hidden = false;
  $("company-name").textContent = session.company.name;
  $("account-name").textContent = session.user.name;
  $("account-role").textContent = roleLabel(session.user.role);
  document.querySelectorAll("[data-admin]").forEach((section) => { section.hidden = !isAdmin(); });
  $("new-record").hidden = !canEdit();
  $("record-query").value = "";
  $("stage-filter").value = "";
  $("status-filter").value = "";
  setView("pipeline");
}

function isAdmin() {
  return session?.user.role === "admin";
}

function canEdit() {
  return isAdmin() || session?.user.role === "editor";
}

function roleLabel(role) {
  return role.charAt(0).toUpperCase() + role.slice(1);
}

async function setView(view) {
  if (!session || (view !== "pipeline" && !isAdmin())) return;
  currentView = view;
  message("notice");
  document.querySelectorAll("[data-page]").forEach((page) => { page.hidden = page.dataset.page !== view; });
  document.querySelectorAll("[data-view]").forEach((button) => {
    if (button.dataset.view === view) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  try {
    if (view === "pipeline") await loadRecords();
    if (view === "people") await loadUsers();
  } catch (error) {
    if (session && currentView === view) message("notice", error.message, "error");
  }
}

function emptyRow(columns, label) {
  const row = node("tr");
  const cell = node("td", label, "empty");
  cell.colSpan = columns;
  row.append(cell);
  return row;
}

async function loadRecords() {
  const revision = sessionRevision;
  const data = await api("/api/records");
  if (revision !== sessionRevision) return;
  records = data.records;
  renderRecords();
}

function renderRecords() {
  const stage = $("stage-filter").value;
  const status = $("status-filter").value;
  const statusOptions = [...new Set(records.map((record) => record.status).filter(Boolean))].sort();
  $("status-filter").replaceChildren(new Option("All statuses", ""), ...statusOptions.map((item) => new Option(item, item)));
  if (statusOptions.includes(status)) $("status-filter").value = status;
  const query = $("record-query").value.trim().toLowerCase();
  const visible = records.filter((record) => {
    const matchesQuery = [record.reference, record.title, record.client, record.owner].some((field) => String(field ?? "").toLowerCase().includes(query));
    return matchesQuery && (!stage || record.type === stage) && (!statusOptions.includes(status) || record.status === status);
  });
  $("stage-summary").replaceChildren(...stages.map((type) => {
    const button = node("button", "", "stage-card");
    button.type = "button";
    button.setAttribute("aria-pressed", String(stage === type));
    button.append(node("span", stageLabels[type]), node("strong", records.filter((record) => record.type === type).length));
    button.addEventListener("click", () => {
      $("stage-filter").value = stage === type ? "" : type;
      renderRecords();
      $("stage-summary").children[stages.indexOf(type)].focus();
    });
    return button;
  }));
  const rows = visible.map((record) => {
    const row = node("tr");
    const details = node("td");
    const link = node("button", record.title || record.reference, "table-link");
    link.type = "button";
    link.dataset.recordId = record.id;
    link.addEventListener("click", () => openRecord(record));
    details.append(link, node("small", record.reference));
    const stageCell = node("td");
    stageCell.append(node("span", record.type, "badge stage-badge"));
    row.append(details, node("td", record.client || "—"), stageCell, node("td", record.status || "—"), node("td", record.endDate || "—"), node("td", record.owner || "—"));
    return row;
  });
  $("records-body").replaceChildren(...(rows.length ? rows : [emptyRow(6, records.length ? "No records match these filters." : "No records in this workspace yet.")]));
  $("record-count").textContent = `Showing ${visible.length} of ${records.length} records`;
}

function openRecord(record = null) {
  recordInForm = record;
  recordForm.reset();
  for (const key of recordFields) recordForm.elements.namedItem(key).value = record?.[key] ?? (key === "type" ? "EOI" : key === "status" ? "Open" : "");
  $("record-fields").disabled = !canEdit();
  $("record-save").hidden = !canEdit();
  $("record-dialog-title").textContent = record ? (canEdit() ? "Edit record" : "Record details") : "New record";
  const provenance = $("record-provenance");
  provenance.textContent = record?.sourceSheet ? `Source sheet: ${record.sourceSheet}` : "";
  provenance.hidden = !provenance.textContent;
  message("record-error");
  $("record-dialog").showModal();
}

function resetImportPreview() {
  importRequest += 1;
  previewedText = "";
  previewedImport = null;
  $("import-preview").hidden = true;
  $("import-commit").hidden = true;
  $("import-body").replaceChildren();
  message("import-error");
}

function renderImport(result, committed = false) {
  const count = committed ? result.importedCount ?? 0 : result.validCount;
  $("import-result-title").textContent = committed ? "Import complete" : "Import preview";
  $("import-result").textContent = committed
    ? `${count} imported · ${result.invalidCount} skipped`
    : `${count} ready · ${result.invalidCount} need review`;
  $("import-commit").hidden = committed || !count;
  $("import-preview").hidden = false;
  const rows = result.rows.map((entry) => {
    const row = node("tr");
    for (const value of [entry.line, entry.reference, entry.title, entry.status]) row.append(node("td", value ?? "—"));
    const errors = entry.errors || [];
    row.append(node("td", errors.length ? errors.join("; ") : committed ? "Imported" : "Ready", errors.length ? "row-error" : ""));
    return row;
  });
  $("import-body").replaceChildren(...(rows.length ? rows : [emptyRow(5, "No data rows found.")]));
}

async function loadUsers() {
  const revision = sessionRevision;
  const data = await api("/api/users");
  if (revision !== sessionRevision || !isAdmin()) return;
  const rows = data.users.map((user) => {
    const row = node("tr");
    const name = node("td");
    if (user.id === session.user.id) name.append(node("strong", user.name), node("small", "Your account"));
    else {
      const button = node("button", user.name, "table-link");
      button.type = "button";
      button.addEventListener("click", () => openUser(user));
      name.append(button);
    }
    row.append(name, node("td", user.email), node("td", roleLabel(user.role)), node("td", user.active ? "Active" : "Inactive"));
    return row;
  });
  $("users-body").replaceChildren(...(rows.length ? rows : [emptyRow(4, "No people found.")]));
}

function openUser(user = null) {
  userInForm = user;
  userForm.reset();
  const editing = Boolean(user);
  $("user-dialog-title").textContent = editing ? `Manage ${user.name}` : "Add person";
  $("new-user-fields").hidden = editing;
  $("user-active-field").hidden = !editing;
  for (const key of ["name", "email", "password"]) userForm.elements.namedItem(key).disabled = editing;
  userForm.elements.namedItem("role").value = user?.role || "viewer";
  userForm.elements.namedItem("active").checked = Boolean(user?.active);
  message("user-error");
  $("user-dialog").showModal();
}

$("login-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form));
  message("login-error");
  whileBusy(event.submitter, async () => {
    try {
      showWorkspace(await api("/api/session", "POST", data));
    } catch (error) {
      message("login-error", error.message);
    } finally {
      form.elements.namedItem("password").value = "";
    }
  });
});

$("sign-out").addEventListener("click", (event) => {
  whileBusy(event.currentTarget, async () => {
    try {
      await api("/api/session", "DELETE");
      showLogin();
    } catch (error) {
      if (session) message("notice", error.message, "error");
    }
  });
});

$("change-password").addEventListener("click", () => {
  if (!session) return;
  passwordForm.reset();
  message("password-error");
  $("password-dialog").showModal();
});

$("password-dialog").addEventListener("close", () => passwordForm.reset());
passwordForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!session) return;
  const { currentPassword, newPassword, confirmation } = Object.fromEntries(new FormData(passwordForm));
  if (newPassword !== confirmation) {
    message("password-error", "The new passwords do not match.");
    passwordForm.elements.namedItem("confirmation").focus();
    return;
  }
  message("password-error");
  whileBusy(event.submitter, async () => {
    try {
      session = await api("/api/session", "PATCH", { currentPassword, newPassword });
      $("password-dialog").close();
      message("notice", "Password updated.");
    } catch (error) {
      passwordForm.reset();
      message("password-error", error.message);
      passwordForm.elements.namedItem("currentPassword").focus();
    }
  });
});

document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
document.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", () => $(button.dataset.close).close("cancel")));
$("record-query").addEventListener("input", renderRecords);
$("stage-filter").addEventListener("change", renderRecords);
$("status-filter").addEventListener("change", renderRecords);
$("new-record").addEventListener("click", () => openRecord());
$("new-user").addEventListener("click", () => openUser());
$("user-dialog").addEventListener("close", () => { userForm.elements.namedItem("password").value = ""; });
$("import-text").addEventListener("input", resetImportPreview);
$("import-file").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const revision = sessionRevision;
  resetImportPreview();
  if (file.size > 512 * 1024) {
    message("import-error", "Choose a CSV or TSV file of 512 KB or less.");
    event.target.value = "";
    return;
  }
  try {
    const text = await file.text();
    if (revision === sessionRevision && event.target.files[0] === file) $("import-text").value = text;
  } catch {
    if (revision === sessionRevision) message("import-error", "The file could not be read. You can paste its rows instead.");
  }
});

recordForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!canEdit()) return;
  const entry = recordInForm;
  const data = Object.fromEntries(new FormData(recordForm));
  message("record-error");
  whileBusy(event.submitter, async () => {
    try {
      if (entry) data.version = entry.version;
      const { record } = await api(entry ? `/api/records/${encodeURIComponent(entry.id)}` : "/api/records", entry ? "PATCH" : "POST", data);
      if (!session) return;
      records = entry ? records.map((item) => item.id === record.id ? record : item) : [record, ...records];
      $("record-dialog").close();
      renderRecords();
      message("notice", entry ? "Record saved." : "Record added.");
    } catch (error) {
      message("record-error", error.status === 409 && /version|changed|stale|modified/i.test(error.message)
        ? `${error.message} Close this form, refresh the pipeline, and reopen the record before retrying.`
        : error.message);
      if (error.status === 409 && session) await loadRecords().catch(() => {});
    }
  });
});

userForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!isAdmin()) return;
  const person = userInForm;
  const formData = new FormData(userForm);
  const data = person ? { role: formData.get("role"), active: formData.has("active") } : Object.fromEntries(formData);
  message("user-error");
  whileBusy(event.submitter, async () => {
    try {
      await api(person ? `/api/users/${encodeURIComponent(person.id)}` : "/api/users", person ? "PATCH" : "POST", data);
      $("user-dialog").close();
      message("notice", person ? "Account updated." : "Account added.");
      await loadUsers().catch((error) => message("notice", error.message, "error"));
    } catch (error) {
      message("user-error", error.message);
    } finally {
      userForm.elements.namedItem("password").value = "";
    }
  });
});

importForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!isAdmin()) return;
  resetImportPreview();
  const text = $("import-text").value;
  const request = importRequest;
  whileBusy(event.submitter, async () => {
    try {
      const result = await api("/api/import/preview", "POST", { text });
      if (request !== importRequest || $("import-text").value !== text) return;
      previewedText = text;
      previewedImport = result;
      renderImport(result);
    } catch (error) {
      if (request === importRequest) message("import-error", error.message);
    }
  });
});

$("import-commit").addEventListener("click", () => {
  if (!previewedImport?.validCount) return;
  $("import-confirmation").textContent = `Add ${previewedImport.validCount} valid rows to the pipeline? Rows that fail validation will be skipped.`;
  $("import-dialog").returnValue = "cancel";
  $("import-dialog").showModal();
});

$("import-dialog").addEventListener("close", () => {
  if ($("import-dialog").returnValue !== "commit" || !previewedImport || !isAdmin()) return;
  const text = previewedText;
  const request = importRequest;
  const editable = [$("import-text"), $("import-file"), importForm.querySelector("button[type='submit']")];
  editable.forEach((control) => { control.disabled = true; });
  whileBusy($("import-commit"), async () => {
    try {
      const result = await api("/api/import/commit", "POST", { text });
      if (request !== importRequest) return;
      previewedText = "";
      previewedImport = null;
      renderImport(result, true);
      message("notice", `${result.importedCount ?? 0} records imported.`);
    } catch (error) {
      if (request === importRequest) message("import-error", error.message);
    } finally {
      editable.forEach((control) => { control.disabled = false; });
    }
  });
});

const template = "type,reference,client,title,category,status,startDate,endDate,owner,notes,sourceSheet\r\n";
$("import-template").href = `data:text/csv;charset=utf-8,${encodeURIComponent(template)}`;

api("/api/session").then(showWorkspace).catch((error) => {
  showLogin(error.status === 401 ? "" : error.message);
});
