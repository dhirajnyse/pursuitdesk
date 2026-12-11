(() => {
  const key = "pursuitDesk:pages-demo:v1";
  const company = { id: "demo-workspace", name: "PursuitDesk Demo", currency: "AED" };
  const user = {
    id: "demo-editor", companyId: company.id, name: "Demo Editor", role: "Editor",
    access: ["tenders", "intake", "reports", "import"],
  };
  const daysFromToday = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  };
  const records = [
    ["RFT-DEMO-001", "Tender", "Community library network upgrade", "Example Council", "Digital", "Active", 5, 240000],
    ["EOI-DEMO-001", "EOI", "Public transport feasibility study", "Example Transit", "Consulting", "Submitted", 10, null],
    ["RFT-DEMO-002", "Tender", "Facilities maintenance renewal", "Example Estates", "Operations", "Negotiation", 12, 680000],
  ].map(([reference, type, title, client, category, status, due, valueAmount]) => ({
    id: reference, companyId: company.id, reference, type, title, client, category, status,
    owner: user.name, startDate: daysFromToday(-4), endDate: daysFromToday(due),
    currency: company.currency, valueAmount, valueText: valueAmount === null ? "" : `AED ${valueAmount}`, rounds: [],
  }));
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {
    // The demo can still open when browser storage is unavailable.
  }
  window.PURSUITDESK_WORKSPACE = {
    demo: true,
    user,
    data: {
      categories: ["Digital", "Consulting", "Operations"], records, intakeRequests: [],
      ...saved?.data, company, users: [user], tenderOnly: true,
    },
    commandMemory: saved?.commandMemory || {},
    persist(data, commandMemory) {
      try {
        localStorage.setItem(key, JSON.stringify({ data, commandMemory }));
      } catch {
        window.alert("This browser could not save your demo changes. They are still available on this page.");
      }
    },
    reload() {
      if (!window.confirm("Reset this browser’s demo to the sample data?")) return;
      try {
        localStorage.removeItem(key);
      } catch {
        // There is no saved demo state to clear when storage is unavailable.
      }
      window.location.reload();
    },
  };
})();
