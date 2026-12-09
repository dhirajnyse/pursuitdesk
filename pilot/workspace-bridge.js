(() => {
  "use strict";

  const rowCollections = ["records", "intakeRequests"];
  const maps = ["bidDecisions", "submissionReady", "governanceReviews", "commandMemory"];
  const roleNames = { admin: "Admin", editor: "Editor", viewer: "Viewer" };
  const commercialAccess = new Set([
    "tenderInsights", "projectInsights", "forecast", "clients", "contracts", "reports", "advisor",
    "autopilot", "timeMachine", "winLab", "decisionTwin", "command",
  ]);
  const commercialFields = {
    valueText: "", valueAmount: null, rounds: [], latestActivity: "",
    agreementNo: "", loaReceived: "", agreementReceived: "",
  };
  const delay = 350;
  let revision = null;
  let acknowledged = null;
  let latest = null;
  let principal = null;
  let pendingAudit = new Map();
  let saveTimer = null;
  let activeSave = null;
  let failure = null;
  let discardOnNavigation = false;
  let checkInProgress = false;
  let lastSessionCheck = 0;
  let notice;
  let noticeMessage;
  let noticeActions;

  const bridge = {
    data: emptyData(),
    user: null,
    commandMemory: {},
    ready: null,
    persist,
    signIn,
    signOut,
    changePassword,
    reload,
    openPasswordDialog,
    addUser: (user) => changeUser("/api/users", "POST", { ...user, role: user.role.toLowerCase() }),
    updateUser: (id, field, value) => changeUser(userPath(id), "PATCH", { [field]: field === "role" ? value.toLowerCase() : value }),
    updateUserAccess: (id, access) => changeUser(userPath(id), "PATCH", { access }),
    removeUser: (id) => changeUser(userPath(id), "PATCH", { active: false }),
  };
  window.PURSUITDESK_WORKSPACE = bridge;
  bridge.ready = initialize();

  function emptyData() {
    return {
      company: { id: "", name: "PursuitDesk" },
      users: [],
      records: [],
      audit: [],
      intakeRequests: [],
      governanceReviews: {},
      bidDecisions: {},
      submissionReady: {},
      accessModelVersion: 57,
    };
  }

  function asMap(value) {
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  }

  function asList(value) {
    return Array.isArray(value) ? value : [];
  }

  function originalRole(role) {
    return roleNames[String(role).toLowerCase()] || "Viewer";
  }

  function workspacePayload(body, session) {
    const payload = body.data || body;
    const normalized = emptyData();
    normalized.company = { ...normalized.company, ...session.company, ...asMap(payload.company) };
    normalized.users = asList(payload.users).map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      active: user.active ?? true,
      companyId: user.companyId || normalized.company.id,
      role: originalRole(user.role),
      access: asList(user.access),
    }));
    const self = normalized.users.find((user) => user.id === session.user.id);
    if (!self) throw new Error("The workspace did not return your account. Sign in again to continue.");
    for (const key of rowCollections) normalized[key] = asList(payload[key]);
    for (const key of maps) {
      if (key !== "commandMemory") normalized[key] = asMap(payload[key]);
    }
    normalized.audit = asList(payload.audit);
    normalized.categories = asList(payload.categories);
    normalized.statuses = asList(payload.statuses);
    normalized.tenderOnly = payload.tenderOnly === true;
    return {
      data: normalized,
      self,
      commandMemory: asMap(body.commandMemory ?? payload.commandMemory),
      revision: readRevision(body),
    };
  }

  function readRevision(body) {
    if (typeof body?.revision === "number" || typeof body?.revision === "string") return body.revision;
    throw new Error("The workspace server did not return a version. Reload to check the latest saved changes.");
  }

  function userPath(id) {
    return `/api/users/${encodeURIComponent(id)}`;
  }

  async function request(path, method = "GET", data) {
    const options = {
      credentials: "same-origin",
      cache: "no-store",
      headers: { Accept: "application/json" },
      method,
    };
    if (data !== undefined) {
      options.headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(data);
    }
    const response = await fetch(path, options);
    const body = await response.json().catch(() => null);
    if (!response.ok) {
      const error = new Error(body?.error || "PursuitDesk could not complete the request. Try again.");
      error.status = response.status;
      throw error;
    }
    return body;
  }

  async function initialize() {
    try {
      const session = await request("/api/session");
      const workspace = workspacePayload(await request("/api/workspace"), session);
      bridge.data = workspace.data;
      bridge.user = { ...workspace.self };
      bridge.commandMemory = workspace.commandMemory;
      revision = workspace.revision;
      principal = workspace.self;
      acknowledged = capture(workspace.data, workspace.commandMemory);
      latest = structuredClone(acknowledged);
      window.addEventListener("beforeunload", warnBeforeLeaving);
      window.addEventListener("focus", recheckWorkspace);
    } catch (error) {
      if (error.status === 401) return;
      show("error", `Could not open the workspace. ${error.message}`, [["Retry", reload]]);
      throw error;
    }
  }

  function capture(data, commandMemory) {
    const commercial = principal?.role === "Admin" || principal?.access.some((key) => commercialAccess.has(key));
    const records = asList(data.records);
    const intakeRequests = asList(data.intakeRequests);
    return structuredClone({
      categories: asList(data.categories),
      statuses: asList(data.statuses),
      records: commercial ? records : records.map((record) => ({ ...record, ...commercialFields })),
      intakeRequests: commercial ? intakeRequests : intakeRequests.map((entry) => ({ ...entry, valueText: "" })),
      bidDecisions: asMap(data.bidDecisions),
      submissionReady: asMap(data.submissionReady),
      governanceReviews: asMap(data.governanceReviews),
      commandMemory: commercial ? asMap(commandMemory) : {},
      audit: asList(data.audit),
    });
  }

  function sameValue(first, second) {
    if (first === second) return true;
    if (!first || !second || typeof first !== "object" || typeof second !== "object") return false;
    if (Array.isArray(first) !== Array.isArray(second)) return false;
    const keys = Object.keys(first);
    return keys.length === Object.keys(second).length
      && keys.every((key) => Object.hasOwn(second, key) && sameValue(first[key], second[key]));
  }

  function rowChanges(old, next) {
    const before = new Map(old.map((item) => [item.id, item]));
    const after = new Map(next.map((item) => [item.id, item]));
    const upsert = [...after.values()].filter((item) => !sameValue(before.get(item.id), item));
    const remove = [...before.keys()].filter((id) => !after.has(id));
    return upsert.length || remove.length ? { upsert, remove } : null;
  }

  function mapChanges(old, next) {
    const set = Object.create(null);
    for (const [key, value] of Object.entries(next)) {
      if (!Object.hasOwn(old, key) || !sameValue(old[key], value)) set[key] = value;
    }
    const remove = Object.keys(old).filter((key) => !Object.hasOwn(next, key));
    return Object.keys(set).length || remove.length ? { set, remove } : null;
  }

  function collectChanges(from, to) {
    const out = {};
    if (!sameValue(from.categories, to.categories)) out.categories = to.categories;
    if (!sameValue(from.statuses, to.statuses)) out.statuses = to.statuses;
    for (const key of rowCollections) {
      const change = rowChanges(from[key], to[key]);
      if (change) out[key] = change;
    }
    for (const key of maps) {
      const change = mapChanges(from[key], to[key]);
      if (change) out[key] = change;
    }
    if (pendingAudit.size) out.audit = [...pendingAudit.values()];
    return out;
  }

  function persist(data, commandMemory) {
    if (!principal || discardOnNavigation) return;
    latest = capture(data ?? latest, commandMemory ?? latest.commandMemory);
    const savedAuditIds = new Set(acknowledged.audit.map((entry) => entry.id));
    for (const entry of latest.audit) {
      if (entry.id && !savedAuditIds.has(entry.id)) pendingAudit.set(entry.id, entry);
    }
    if (failure) return;
    if (!activeSave && !hasChanges()) {
      clearTimeout(saveTimer);
      show("saved", "All changes saved.");
      return;
    }
    show("saving", "Saving changes…");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => flush().catch(() => {}), delay);
  }

  function hasChanges() {
    return Boolean(latest && acknowledged && Object.keys(collectChanges(acknowledged, latest)).length);
  }

  function flush() {
    clearTimeout(saveTimer);
    if (failure) return Promise.reject(failure);
    if (activeSave) return activeSave;
    if (!hasChanges()) return Promise.resolve();
    activeSave = sendChanges().finally(() => { activeSave = null; });
    return activeSave;
  }

  async function sendChanges() {
    try {
      while (hasChanges()) {
        const submitted = latest;
        const changes = collectChanges(acknowledged, submitted);
        const receipt = await request("/api/workspace", "PATCH", { revision, changes });
        revision = readRevision(receipt);
        const acknowledgedAudit = new Map(acknowledged.audit.map((event) => [event.id, event]));
        for (const event of changes.audit || []) {
          acknowledgedAudit.set(event.id, event);
          pendingAudit.delete(event.id);
        }
        acknowledged = { ...submitted, audit: [...acknowledgedAudit.values()] };
      }
      show("saved", "All changes saved.");
    } catch (error) {
      failure = error;
      showSaveFailure(error);
      throw error;
    }
  }

  function showSaveFailure(error) {
    const actions = [["Reload latest", reload], ["Download unsaved changes", downloadChanges]];
    if (error.status === 409) {
      show("conflict", "Another session saved changes first. Your edits are still on this page and have not been saved. Download them before reloading.", actions);
      describeRecordConflicts(error, actions);
      return;
    }
    if (error.status === 401 || error.status === 403) {
      show("error", "Your session or access changed. Your edits have not been saved. Download them before reloading.", actions);
      return;
    }
    if (!error.status || error.status >= 500 || error.status === 429) {
      actions.unshift(["Retry save", retrySave]);
    }
    show("error", `Changes were not saved. ${error.message}`, actions);
  }

  async function describeRecordConflicts(error, actions) {
    try {
      const snapshot = await request("/api/workspace");
      if (failure !== error) return;
      const remote = new Map(asList(snapshot.data?.records).map((record) => [record.id, record]));
      const base = new Map(acknowledged.records.map((record) => [record.id, record]));
      const changes = collectChanges(acknowledged, latest).records;
      const label = (record) => record.title || record.reference || "Untitled record";
      const overlap = [];
      const comparisons = [];
      const fieldLabel = (field) => ({
        endDate: "due date", startDate: "start date", valueText: "amount", valueAmount: "amount",
      }[field] || field);
      for (const record of changes?.upsert || []) {
        const before = base.get(record.id);
        const current = remote.get(record.id);
        if (before && !current) overlap.push(`${label(record)} was removed or is no longer visible`);
        else if (current && !sameValue(before, current)) {
          const fields = Object.keys(record).filter((field) => field !== "id" && field !== "companyId"
            && !sameValue(before?.[field], record[field])
            && !sameValue(before?.[field], current[field])
            && !sameValue(record[field], current[field]));
          if (fields.length) {
            overlap.push(`${label(record)}: ${[...new Set(fields.map(fieldLabel))].join(", ")}`);
            for (const field of fields) {
              if (field === "valueAmount" && fields.includes("valueText")) continue;
              if ([current[field], record[field]].some((value) => value != null && typeof value === "object")) continue;
              comparisons.push({ title: label(record), field: fieldLabel(field), saved: current[field], draft: record[field] });
            }
          }
        }
      }
      for (const id of changes?.remove || []) {
        const before = base.get(id);
        const current = remote.get(id);
        if (before && current && !sameValue(before, current)) overlap.push(`${label(before)} was edited before your deletion`);
      }
      const detail = overlap.length
        ? ` Overlap: ${overlap.slice(0, 3).join("; ")}${overlap.length > 3 ? ", and more" : ""}.`
        : changes ? " No overlapping record fields were found." : "";
      const recoveryActions = comparisons.length ? [["Compare edits", () => showConflictComparison(comparisons)], ...actions] : actions;
      show("conflict", `Another session saved first. Your edits are still on this page.${detail} Download them before reloading.`, recoveryActions);
    } catch {
      // The original recovery actions remain usable if the latest snapshot is unavailable.
    }
  }

  function showConflictComparison(comparisons) {
    const dialog = document.createElement("dialog");
    dialog.className = "workspace-conflict-dialog";
    dialog.setAttribute("aria-labelledby", "conflict-comparison-title");
    const add = (container, tag, text) => {
      const element = document.createElement(tag);
      element.textContent = text;
      container.append(element);
      return element;
    };
    add(dialog, "h2", "Compare edits").id = "conflict-comparison-title";
    add(dialog, "p", "Copy the text you want to keep, or download all unsaved changes before reloading.");
    const list = add(dialog, "div", "");
    list.className = "workspace-conflict-list";
    for (const { title, field, saved, draft } of comparisons) {
      const section = add(list, "section", "");
      add(section, "h3", `${title} · ${field}`);
      const values = add(section, "dl", "");
      for (const [label, value] of [["Saved on the server", saved], ["Your unsaved edit", draft]]) {
        const column = add(values, "div", "");
        add(column, "dt", label);
        add(column, "dd", value == null || value === "" ? "(Empty)" : String(value));
      }
    }
    const close = add(dialog, "button", "Close");
    close.className = "ghost-btn";
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    document.body.append(dialog);
    dialog.showModal();
  }

  function retrySave() {
    failure = null;
    show("saving", "Saving changes…");
    return flush().catch(() => {});
  }

  function downloadChanges() {
    const contents = JSON.stringify({ revision, changes: collectChanges(acknowledged, latest) }, null, 2);
    const url = URL.createObjectURL(new Blob([contents], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "pursuitdesk-unsaved-changes.json";
    link.hidden = true;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function warnBeforeLeaving(event) {
    if (!discardOnNavigation && (activeSave || hasChanges())) {
      event.preventDefault();
      event.returnValue = "";
    }
  }

  function reload() {
    if ((activeSave || hasChanges()) && !window.confirm("Discard the unsaved changes on this page and reload saved workspace data?")) return;
    discardOnNavigation = true;
    clearTimeout(saveTimer);
    window.location.reload();
  }

  async function signIn(email, password) {
    try {
      await request("/api/session", "POST", { email, password });
      reload();
    } catch (error) {
      show("error", error.message);
      throw error;
    }
  }

  async function signOut() {
    await flush();
    try {
      await request("/api/session", "DELETE");
      reload();
    } catch (error) {
      show("error", error.message);
      throw error;
    }
  }

  async function changeUser(path, method, data) {
    await flush();
    try {
      await request(path, method, data);
      if (hasChanges() || activeSave) await flush();
      reload();
    } catch (error) {
      if (!failure) show("error", error.message, [["Refresh", reload]]);
      throw error;
    }
  }

  async function changePassword(currentPassword, newPassword) {
    await flush();
    await request("/api/session", "PATCH", { currentPassword, newPassword });
    reload();
  }

  function openPasswordDialog() {
    const dialog = document.createElement("dialog");
    dialog.className = "workspace-password-dialog";
    dialog.setAttribute("aria-labelledby", "workspace-password-title");
    const form = document.createElement("form");
    const title = document.createElement("h2");
    title.id = "workspace-password-title";
    title.textContent = "Change password";
    const fields = [
      ["currentPassword", "Current password", "current-password", 1],
      ["newPassword", "New password (12 or more characters)", "new-password", 12],
      ["confirmPassword", "Confirm new password", "new-password", 12],
    ].map(([name, labelText, autocomplete, minLength]) => {
      const label = document.createElement("label");
      label.textContent = labelText;
      const input = document.createElement("input");
      Object.assign(input, { type: "password", name, autocomplete, minLength, maxLength: 128, required: true });
      label.append(input);
      return label;
    });
    const errorMessage = document.createElement("p");
    errorMessage.setAttribute("role", "alert");
    const actions = document.createElement("div");
    actions.className = "workspace-password-actions";
    const cancel = document.createElement("button");
    Object.assign(cancel, { type: "button", textContent: "Cancel" });
    cancel.addEventListener("click", () => dialog.close());
    const update = document.createElement("button");
    Object.assign(update, { type: "submit", textContent: "Update password" });
    actions.append(cancel, update);
    form.append(title, ...fields, errorMessage, actions);
    dialog.append(form);
    dialog.addEventListener("close", () => {
      form.reset();
      dialog.remove();
    }, { once: true });
    dialog.addEventListener("cancel", (event) => {
      if (update.disabled) event.preventDefault();
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const { currentPassword, newPassword, confirmPassword } = Object.fromEntries(new FormData(form));
      if (newPassword !== confirmPassword) {
        errorMessage.textContent = "The new passwords do not match.";
        form.elements.namedItem("confirmPassword").focus();
        return;
      }
      errorMessage.textContent = "";
      update.disabled = true;
      cancel.disabled = true;
      try {
        await changePassword(currentPassword, newPassword);
        form.reset();
      } catch (error) {
        form.reset();
        errorMessage.textContent = error.message;
        form.elements.namedItem("currentPassword").focus();
        cancel.disabled = false;
        update.disabled = false;
      }
    });
    document.body.append(dialog);
    dialog.showModal();
  }

  async function recheckWorkspace() {
    if (!principal || activeSave || failure || hasChanges() || checkInProgress || Date.now() - lastSessionCheck < 5000) return;
    checkInProgress = true;
    lastSessionCheck = Date.now();
    try {
      const session = await request("/api/session");
      const workspace = workspacePayload(await request("/api/workspace"), session);
      if (activeSave || failure || hasChanges()) return;
      const self = workspace.self;
      const sameAccess = sameValue([...self.access].sort(), [...principal.access].sort());
      if (self.id !== principal.id || self.companyId !== principal.companyId || self.role !== principal.role || !sameAccess) {
        reload();
      } else if (workspace.revision !== revision) {
        show("updates", "New workspace updates are available.", [["Refresh", reload]]);
      }
    } catch (error) {
      if (error.status === 401 && !activeSave && !hasChanges() && !failure) reload();
    } finally {
      checkInProgress = false;
    }
  }

  function show(state, message, actions = []) {
    if (!notice) {
      notice = document.getElementById("workspace-sync") || document.createElement("aside");
      notice.id = "workspace-sync";
      notice.className = "workspace-sync";
      notice.setAttribute("aria-label", "Workspace sync");
      noticeMessage = document.createElement("div");
      noticeMessage.className = "workspace-sync-message";
      noticeMessage.setAttribute("role", "status");
      noticeActions = document.createElement("div");
      noticeActions.className = "workspace-sync-actions";
      notice.replaceChildren(noticeMessage, noticeActions);
      if (!notice.isConnected) document.body.append(notice);
    }
    notice.dataset.state = state;
    noticeMessage.textContent = message;
    noticeActions.replaceChildren(...actions.map(([label, handler]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", handler);
      return button;
    }));
  }
})();
