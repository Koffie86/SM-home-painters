const STORAGE_KEY = "smhp-costing-draft-v1";
const SAVED_KEY = "smhp-costing-saved-v1";

const prepMultipliers = {
  Clean: 0.9,
  Standard: 1,
  Repair: 1.25,
  Heavy: 1.6
};

const serviceDefaults = {
  Painting: {
    surface: "Interior walls",
    measure: "Room walls",
    unit: "m2",
    coats: 2,
    coverage: 8,
    labourUnitCost: 0,
    production: 8,
    prep: "Standard"
  },
  "Laminated flooring": {
    surface: "Laminate flooring",
    measure: "Flat area",
    unit: "m2",
    coats: 1,
    coverage: 1,
    labourUnitCost: 0,
    production: 5,
    prep: "Standard"
  },
  "PVC ceiling": {
    surface: "PVC ceiling",
    measure: "Flat area",
    unit: "m2",
    coats: 1,
    coverage: 1,
    labourUnitCost: 0,
    production: 4,
    prep: "Standard"
  },
  Welding: {
    surface: "Welding",
    measure: "Manual qty",
    unit: "linear m",
    coats: 1,
    coverage: 1,
    labourUnitCost: 0,
    production: 2,
    prep: "Repair"
  }
};

const surfaceDefaults = {
  "Interior walls": { service: "Painting", coverage: 8, production: 8, measure: "Room walls", unit: "m2" },
  "Exterior walls": { service: "Painting", coverage: 7, production: 6, measure: "Wall face", unit: "m2" },
  Ceiling: { service: "Painting", coverage: 8, production: 6, measure: "Flat area", unit: "m2" },
  Doors: { service: "Painting", coverage: 9, production: 4, measure: "Manual qty", unit: "m2" },
  Trim: { service: "Painting", coverage: 10, production: 5, measure: "Manual qty", unit: "m2" },
  Primer: { service: "Painting", coverage: 7, production: 8, measure: "Manual qty", unit: "m2" },
  Waterproofing: { service: "Painting", coverage: 4, production: 5, measure: "Flat area", unit: "m2" },
  "Laminate flooring": { service: "Laminated flooring", coverage: 1, production: 5, measure: "Flat area", unit: "m2" },
  "PVC ceiling": { service: "PVC ceiling", coverage: 1, production: 4, measure: "Flat area", unit: "m2" },
  Welding: { service: "Welding", coverage: 1, production: 2, measure: "Manual qty", unit: "linear m" }
};

const methodOptions = ["Room walls", "Wall face", "Flat area", "Manual qty"];
const serviceOptions = Object.keys(serviceDefaults);
const surfaceOptions = Object.keys(surfaceDefaults);
const unitOptions = ["m2", "linear m", "each", "lot"];
const extraSourceOptions = ["Manual", "Painting litres", "Laminate m2", "PVC ceiling m2", "Welding qty", "All measured m2"];
const extraSourceDefaults = {
  Manual: { category: "Materials", item: "", unit: "each", packageSize: 1, cost: 0 },
  "Painting litres": { category: "Materials", item: "Paint tins", unit: "L", packageSize: 20, cost: 650 },
  "Laminate m2": { category: "Materials", item: "Laminate boxes", unit: "m2", packageSize: 1, cost: 180 },
  "PVC ceiling m2": { category: "Materials", item: "PVC ceiling packs", unit: "m2", packageSize: 1, cost: 220 },
  "Welding qty": { category: "Materials", item: "Welding consumables", unit: "linear m", packageSize: 1, cost: 120 },
  "All measured m2": { category: "Materials", item: "General material packs", unit: "m2", packageSize: 1, cost: 0 }
};
const extraCategories = ["Materials", "Equipment", "Subcontractor", "Labour adjustment", "Other"];

let state = loadDraft();
let saveTimer;

const dom = {
  scopeBody: document.getElementById("scope-body"),
  extrasBody: document.getElementById("extras-body"),
  quotePreview: document.getElementById("quote-preview"),
  savedList: document.getElementById("saved-list"),
  saveState: document.getElementById("save-state"),
  importFile: document.getElementById("import-file")
};

document.addEventListener("DOMContentLoaded", init);

function init() {
  bindStaticFields();
  renderScopeRows();
  renderExtraRows();
  refreshOutputs();
  renderSavedQuotes();
  wireEvents();
}

function wireEvents() {
  document.addEventListener("input", handleFieldChange);
  document.addEventListener("change", handleFieldChange);
  document.addEventListener("click", handleClick);
  dom.importFile.addEventListener("change", importQuoteFile);
}

function defaultState() {
  const today = dateString(new Date());
  const valid = dateString(addDays(new Date(), 14));

  return {
    job: {
      quoteNumber: nextQuoteNumber(),
      quoteDate: today,
      validUntil: valid,
      clientName: "",
      clientPhone: "",
      clientEmail: "",
      siteAddress: "",
      projectType: "Interior painting",
      scopeSummary: "Preparation, surface repairs where allowed, two coat paint application, site clean-up, and final walkthrough.",
      exclusions: "Structural repairs\nDamp or waterproofing work unless listed\nMoving heavy furniture\nUnforeseen substrate failure",
      terms: "Quote valid until the date shown above.\nDeposit required before work starts.\nFinal balance due on completion.\nColour changes after materials are purchased may change the price."
    },
    settings: {
      currency: "ZAR",
      companyName: "SM Home Painters",
      companyPhone: "",
      companyEmail: "",
      companyAddress: "",
      labourRate: 181.25,
      usePayrollRate: true,
      workerOneDailyRate: 550,
      workerTwoDailyRate: 550,
      workerThreeDailyRate: 350,
      workHoursPerDay: 8,
      payrollExtrasPercent: 0,
      travelCost: 250,
      wastePercent: 10,
      sundriesPercent: 5,
      useActualOverheads: true,
      overheadRent: 0,
      overheadVehicle: 0,
      overheadInsurance: 0,
      overheadPhone: 0,
      overheadTools: 0,
      overheadAdmin: 0,
      billableDaysPerMonth: 20,
      jobDays: 1,
      useCalculatedJobDays: true,
      fixedQuoteOverhead: 0,
      contingencyPercent: 5,
      overheadPercent: 8,
      profitPercent: 20,
      vatEnabled: true,
      vatPercent: 15,
      depositPercent: 50
    },
    scope: [
      createScopeRow({
        location: "Bedroom 1",
        service: "Painting",
        surface: "Interior walls",
        measure: "Room walls",
        length: 4,
        width: 3,
        height: 2.6,
        openings: 3,
        coats: 2
      }),
      createScopeRow({
        location: "Bedroom 1",
        service: "Painting",
        surface: "Ceiling",
        measure: "Flat area",
        length: 4,
        width: 3,
        height: 0,
        openings: 0,
        coats: 2
      })
    ],
    extras: [
      createExtraRow({
        category: "Materials",
        item: "Paint tins",
        source: "Painting litres",
        unit: "L",
        packageSize: 20,
        cost: 650
      }),
      createExtraRow({
        item: "Masking tape, filler, plastic, rollers",
        source: "Manual",
        qty: 1,
        unit: "lot",
        packageSize: 1,
        cost: 450
      })
    ],
    updatedAt: new Date().toISOString()
  };
}

function createScopeRow(overrides = {}) {
  const service = overrides.service || "Painting";
  const serviceDefault = serviceDefaults[service] || serviceDefaults.Painting;
  const surface = overrides.surface || serviceDefault.surface;
  const defaults = surfaceDefaults[surface] || surfaceDefaults[serviceDefault.surface] || surfaceDefaults["Interior walls"];

  return {
    id: cryptoId(),
    location: "",
    service,
    surface,
    measure: defaults.measure,
    unit: defaults.unit || serviceDefault.unit,
    length: 0,
    width: 0,
    height: 0,
    manualArea: 0,
    openings: 0,
    coats: serviceDefault.coats,
    coverage: defaults.coverage,
    labourUnitCost: serviceDefault.labourUnitCost,
    production: defaults.production,
    prep: serviceDefault.prep,
    ...overrides
  };
}

function createExtraRow(overrides = {}) {
  const source = overrides.source || "Manual";
  const defaults = extraSourceDefaults[source] || extraSourceDefaults.Manual;
  return {
    id: cryptoId(),
    category: defaults.category,
    item: defaults.item,
    source,
    qty: 1,
    unit: defaults.unit,
    packageSize: defaults.packageSize,
    cost: defaults.cost,
    markup: 0,
    ...overrides
  };
}

function loadDraft() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return defaultState();
    return normalizeState(JSON.parse(stored));
  } catch {
    return defaultState();
  }
}

function normalizeState(input) {
  const base = defaultState();
  const merged = {
    ...base,
    ...input,
    job: { ...base.job, ...(input.job || {}) },
    settings: { ...base.settings, ...(input.settings || {}) },
    scope: Array.isArray(input.scope) && input.scope.length ? input.scope.map(normalizeScopeRow) : base.scope,
    extras: Array.isArray(input.extras) ? input.extras.map(normalizeExtraRow) : base.extras
  };

  ensureMaterialAddons(merged);

  return merged;
}

function normalizeScopeRow(row) {
  const service = serviceOptions.includes(row.service) ? row.service : (surfaceDefaults[row.surface]?.service || "Painting");
  const serviceDefault = serviceDefaults[service] || serviceDefaults.Painting;
  const surface = surfaceOptions.includes(row.surface) ? row.surface : serviceDefault.surface;
  const defaults = surfaceDefaults[surface] || surfaceDefaults[serviceDefault.surface] || surfaceDefaults["Interior walls"];
  const measure = row.measure === "Manual m2" ? "Manual qty" : row.measure;
  return {
    ...createScopeRow({ service, surface }),
    ...row,
    id: row.id || cryptoId(),
    service,
    surface,
    unit: unitOptions.includes(row.unit) ? row.unit : defaults.unit,
    measure: methodOptions.includes(measure) ? measure : defaults.measure,
    labourUnitCost: Number.isFinite(Number(row.labourUnitCost)) ? Number(row.labourUnitCost) : serviceDefault.labourUnitCost,
    prep: prepMultipliers[row.prep] ? row.prep : "Standard"
  };
}

function normalizeExtraRow(row) {
  const source = extraSourceOptions.includes(row.source) ? row.source : "Manual";
  const defaults = extraSourceDefaults[source] || extraSourceDefaults.Manual;
  return {
    ...createExtraRow({ source }),
    ...row,
    id: row.id || cryptoId(),
    source,
    category: extraCategories.includes(row.category) ? row.category : defaults.category,
    unit: row.unit || defaults.unit,
    packageSize: Number.isFinite(Number(row.packageSize)) ? Number(row.packageSize) : defaults.packageSize,
    cost: Number.isFinite(Number(row.cost)) ? Number(row.cost) : defaults.cost
  };
}

function ensureMaterialAddons(draft) {
  const hasAutoMaterials = draft.extras.some((row) => row.source && row.source !== "Manual");
  const hasPainting = draft.scope.some((row) => row.service === "Painting");

  if (!hasAutoMaterials && hasPainting) {
    draft.extras.unshift(createExtraRow({
      category: "Materials",
      item: "Paint tins",
      source: "Painting litres",
      unit: "L",
      packageSize: 20,
      cost: 650
    }));
  }
}

function bindStaticFields() {
  document.querySelectorAll("[data-bind]").forEach((field) => {
    setInputValue(field, getByPath(state, field.dataset.bind));
  });
}

function handleFieldChange(event) {
  const field = event.target;

  if (field.matches("[data-bind]")) {
    setByPath(state, field.dataset.bind, readInputValue(field));
    markDirty();
    refreshOutputs();
    return;
  }

  if (field.matches("[data-list]")) {
    const row = state[field.dataset.list].find((item) => item.id === field.dataset.id);
    if (!row) return;
    row[field.dataset.key] = readInputValue(field);
    if (field.dataset.key === "service") applyServiceDefaults(row);
    if (field.dataset.key === "surface") applySurfaceDefaults(row);
    if (field.dataset.key === "source") applyExtraSourceDefaults(row);
    markDirty();
    if (field.dataset.key === "service" || field.dataset.key === "surface") renderScopeRows();
    if (field.dataset.key === "source") renderExtraRows();
    refreshOutputs();
  }
}

function handleClick(event) {
  const tabElement = event.target.closest("[data-tab]");
  if (tabElement) {
    showTab(tabElement.dataset.tab);
    return;
  }

  const actionElement = event.target.closest("[data-action]");
  if (!actionElement) return;

  const { action, id, list } = actionElement.dataset;

  if (action === "add-scope") {
    state.scope.push(createScopeRow({ location: nextAreaName() }));
    renderScopeRows();
    markDirty();
    refreshOutputs();
  }

  if (action === "add-extra") {
    state.extras.push(createExtraRow());
    renderExtraRows();
    markDirty();
    refreshOutputs();
  }

  if (action === "remove-row") {
    state[list] = state[list].filter((item) => item.id !== id);
    if (list === "scope") renderScopeRows();
    if (list === "extras") renderExtraRows();
    markDirty();
    refreshOutputs();
  }

  if (action === "duplicate-row") {
    const source = state[list].find((item) => item.id === id);
    if (!source) return;
    const clone = { ...source, id: cryptoId() };
    state[list].push(clone);
    if (list === "scope") renderScopeRows();
    if (list === "extras") renderExtraRows();
    markDirty();
    refreshOutputs();
  }

  if (action === "new-quote") newQuote();
  if (action === "save-quote") saveCurrentQuote();
  if (action === "export-json") exportJson();
  if (action === "print-quote") printQuote();
  if (action === "import-click") dom.importFile.click();
  if (action === "load-saved") loadSavedQuote(id);
  if (action === "delete-saved") deleteSavedQuote(id);
  if (action === "show-tab") showTab(id);
}

function applySurfaceDefaults(row) {
  const defaults = surfaceDefaults[row.surface] || surfaceDefaults["Interior walls"];
  row.service = defaults.service || row.service || "Painting";
  row.coverage = defaults.coverage;
  row.production = defaults.production;
  row.measure = defaults.measure;
  row.unit = defaults.unit || row.unit || "m2";
}

function applyServiceDefaults(row) {
  const defaults = serviceDefaults[row.service] || serviceDefaults.Painting;
  row.surface = defaults.surface;
  row.measure = defaults.measure;
  row.unit = defaults.unit;
  row.coats = defaults.coats;
  row.coverage = defaults.coverage;
  row.labourUnitCost = defaults.labourUnitCost;
  row.production = defaults.production;
  row.prep = defaults.prep;
}

function applyExtraSourceDefaults(row) {
  const defaults = extraSourceDefaults[row.source] || extraSourceDefaults.Manual;
  row.category = defaults.category;
  if (row.source !== "Manual") row.item = defaults.item;
  else row.item = row.item || defaults.item;
  row.unit = defaults.unit;
  row.packageSize = defaults.packageSize;
  row.cost = defaults.cost;
}

function renderScopeRows() {
  dom.scopeBody.innerHTML = state.scope.map((row) => {
    return `
      <tr data-row-id="${escapeAttr(row.id)}">
        <td>${selectInput("scope", row, "service", serviceOptions)}</td>
        <td>${textInput("scope", row, "location")}</td>
        <td>${selectInput("scope", row, "surface", surfaceOptions)}</td>
        <td>${selectInput("scope", row, "measure", methodOptions)}</td>
        <td>${selectInput("scope", row, "unit", unitOptions)}</td>
        <td>${numberInput("scope", row, "length", "0.1")}</td>
        <td>${numberInput("scope", row, "width", "0.1")}</td>
        <td>${numberInput("scope", row, "height", "0.1")}</td>
        <td>${numberInput("scope", row, "manualArea", "0.1")}</td>
        <td>${numberInput("scope", row, "openings", "0.1")}</td>
        <td>${numberInput("scope", row, "coats", "1")}</td>
        <td>${numberInput("scope", row, "coverage", "0.1")}</td>
        <td>${numberInput("scope", row, "labourUnitCost", "1")}</td>
        <td>${numberInput("scope", row, "production", "0.1")}</td>
        <td>${selectInput("scope", row, "prep", Object.keys(prepMultipliers))}</td>
        <td><span class="calc-cell" data-calc="area" data-id="${escapeAttr(row.id)}">0</span></td>
        <td><span class="calc-cell" data-calc="litres" data-id="${escapeAttr(row.id)}">0 L</span></td>
        <td><span class="calc-cell" data-calc="labour" data-id="${escapeAttr(row.id)}">R0.00</span></td>
        <td><span class="calc-cell" data-calc="unit-cost" data-id="${escapeAttr(row.id)}">R0.00</span></td>
        <td>
          <div class="row-actions">
            <button type="button" class="mini-button" data-action="duplicate-row" data-list="scope" data-id="${escapeAttr(row.id)}" title="Duplicate row" aria-label="Duplicate row">+</button>
            <button type="button" class="mini-button danger" data-action="remove-row" data-list="scope" data-id="${escapeAttr(row.id)}" title="Remove row" aria-label="Remove row">x</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

function renderExtraRows() {
  dom.extrasBody.innerHTML = state.extras.map((row) => {
    return `
      <tr data-row-id="${escapeAttr(row.id)}">
        <td>${selectInput("extras", row, "category", extraCategories)}</td>
        <td>${textInput("extras", row, "item")}</td>
        <td>${selectInput("extras", row, "source", extraSourceOptions)}</td>
        <td>${numberInput("extras", row, "qty", "0.1")}</td>
        <td>${textInput("extras", row, "unit")}</td>
        <td>${numberInput("extras", row, "packageSize", "0.1")}</td>
        <td>${numberInput("extras", row, "cost", "1")}</td>
        <td>${numberInput("extras", row, "markup", "1")}</td>
        <td><span class="calc-cell" data-calc="extra-required" data-id="${escapeAttr(row.id)}">0</span></td>
        <td><span class="calc-cell" data-calc="extra-packs" data-id="${escapeAttr(row.id)}">0</span></td>
        <td><span class="calc-cell" data-calc="extra-total" data-id="${escapeAttr(row.id)}">R0.00</span></td>
        <td>
          <div class="row-actions">
            <button type="button" class="mini-button" data-action="duplicate-row" data-list="extras" data-id="${escapeAttr(row.id)}" title="Duplicate row" aria-label="Duplicate row">+</button>
            <button type="button" class="mini-button danger" data-action="remove-row" data-list="extras" data-id="${escapeAttr(row.id)}" title="Remove row" aria-label="Remove row">x</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

function refreshOutputs() {
  updatePayrollDisplay();
  const totals = calculateTotals();
  updateOverheadDisplay(totals.overhead, totals.jobDays, totals.hours);

  state.scope.forEach((row) => {
    const calc = calculateScopeRow(row);
    setCalc("area", row.id, `${formatNumber(calc.quantity)} ${escapeHtml(calc.unit)}`);
    setCalc("litres", row.id, calc.litres ? `${formatNumber(calc.litres)} L` : "-");
    setCalc("labour", row.id, money(calc.labourCost));
    setCalc("unit-cost", row.id, money(calc.unitCost));
  });

  state.extras.forEach((row) => {
    const calc = calculateExtraRow(row);
    setCalc("extra-required", row.id, `${formatNumber(calc.requiredQuantity)} ${escapeHtml(row.unit || "")}`.trim());
    setCalc("extra-packs", row.id, formatNumber(calc.packages));
    setCalc("extra-total", row.id, money(calc.total));
  });

  setText("total-paint", money(totals.paintMaterials));
  setText("total-labour", money(totals.labour));
  setText("total-extras", money(totals.extras));
  setText("total-travel", money(totals.travel));
  setText("total-sundries", money(totals.sundries));
  setText("total-contingency", money(totals.contingency));
  setText("total-overhead", money(totals.overhead));
  setText("total-profit", money(totals.profit));
  setText("total-vat", money(totals.vat));
  setText("total-area", `${formatNumber(totals.area)} m2`);
  setText("total-direct-m2", money(totals.directCostPerM2));
  setText("total-exvat-m2", money(totals.exVatPerM2));
  setText("total-incvat-m2", money(totals.incVatPerM2));
  setText("total-grand", money(totals.grandTotal));
  setText("total-deposit", money(totals.deposit));

  renderQuotePreview(totals);
}

function calculateScopeRow(row) {
  const quantity = calculateQuantity(row);
  const area = row.unit === "m2" ? quantity : 0;
  const coats = positive(row.coats);
  const coverage = positive(row.coverage) || 1;
  const production = positive(row.production) || 1;
  const waste = percent(state.settings.wastePercent);
  const prep = prepMultipliers[row.prep] || 1;
  const isPainting = row.service === "Painting";
  const workedQuantity = isPainting ? quantity * coats : quantity;
  const litres = isPainting ? (workedQuantity / coverage) * (1 + waste) : 0;
  const materialQuantity = isPainting ? litres : quantity * (1 + waste);
  const hours = (workedQuantity / production) * prep;
  const labourCost = (hours * getLabourRate()) + (quantity * positive(row.labourUnitCost));
  const lineCost = labourCost;
  const unitCost = quantity ? labourCost / quantity : 0;

  return {
    area,
    quantity,
    unit: row.unit || "m2",
    workedQuantity,
    litres,
    materialQuantity,
    materialCost: 0,
    hours,
    labourCost,
    lineCost,
    unitCost
  };
}

function getDailyPayrollBase() {
  return positive(state.settings.workerOneDailyRate)
    + positive(state.settings.workerTwoDailyRate)
    + positive(state.settings.workerThreeDailyRate);
}

function getDailyPayrollLoaded() {
  return getDailyPayrollBase() * (1 + percent(state.settings.payrollExtrasPercent));
}

function getPayrollHourlyRate() {
  const hours = positive(state.settings.workHoursPerDay) || 1;
  return getDailyPayrollLoaded() / hours;
}

function getLabourRate() {
  return state.settings.usePayrollRate ? getPayrollHourlyRate() : positive(state.settings.labourRate);
}

function getMonthlyOverheadTotal() {
  return positive(state.settings.overheadRent)
    + positive(state.settings.overheadVehicle)
    + positive(state.settings.overheadInsurance)
    + positive(state.settings.overheadPhone)
    + positive(state.settings.overheadTools)
    + positive(state.settings.overheadAdmin);
}

function getCalculatedJobDays(totalHours) {
  const hoursPerDay = positive(state.settings.workHoursPerDay) || 1;
  const exactDays = positive(totalHours) / hoursPerDay;
  return exactDays ? Math.ceil(exactDays * 2) / 2 : 0;
}

function getQuoteJobDays(totalHours) {
  return state.settings.useCalculatedJobDays
    ? getCalculatedJobDays(totalHours)
    : positive(state.settings.jobDays);
}

function getActualQuoteOverhead(jobDays) {
  const monthly = getMonthlyOverheadTotal();
  const billableDays = positive(state.settings.billableDaysPerMonth) || 1;
  return (monthly / billableDays * jobDays) + positive(state.settings.fixedQuoteOverhead);
}

function updateOverheadDisplay(overheadAmount, jobDays = 0, totalHours = 0) {
  const jobDaysInput = document.querySelector('[data-bind="settings.jobDays"]');

  setText("overhead-monthly", money(getMonthlyOverheadTotal()));
  setText("overhead-hours", `${formatNumber(totalHours)} h`);
  setText("overhead-quote", money(overheadAmount));

  if (jobDaysInput) {
    jobDaysInput.disabled = Boolean(state.settings.useCalculatedJobDays);
    if (state.settings.useCalculatedJobDays) jobDaysInput.value = roundHalfDay(jobDays);
  }
}

function updatePayrollDisplay() {
  const labourInput = document.querySelector('[data-bind="settings.labourRate"]');
  const payrollRate = getPayrollHourlyRate();

  setText("payroll-daily", money(getDailyPayrollLoaded()));
  setText("payroll-hourly", `${money(payrollRate)} / h`);

  if (labourInput) {
    labourInput.disabled = Boolean(state.settings.usePayrollRate);
    if (state.settings.usePayrollRate) labourInput.value = roundMoney(payrollRate);
  }
}

function calculateQuantity(row) {
  if (row.unit !== "m2" || row.measure === "Manual qty") {
    return positive(row.manualArea);
  }

  const length = positive(row.length);
  const width = positive(row.width);
  const height = positive(row.height);
  const openings = positive(row.openings);
  let area = 0;

  if (row.measure === "Room walls") area = ((length + width) * 2 * height) - openings;
  if (row.measure === "Wall face") area = (length * height) - openings;
  if (row.measure === "Flat area") area = (length * width) - openings;

  return Math.max(0, area);
}

function calculateExtraRow(row) {
  const requiredQuantity = getExtraRequiredQuantity(row);
  const packageSize = positive(row.packageSize) || 1;
  const packages = requiredQuantity ? Math.ceil(requiredQuantity / packageSize) : 0;
  const base = packages * positive(row.cost);
  const total = base * (1 + percent(row.markup));
  return { requiredQuantity, packageSize, packages, base, total };
}

function getExtraRequiredQuantity(row) {
  if (!row.source || row.source === "Manual") return positive(row.qty);

  return state.scope.reduce((total, scopeRow) => {
    const calc = calculateScopeRow(scopeRow);

    if (row.source === "Painting litres" && scopeRow.service === "Painting") return total + calc.litres;
    if (row.source === "Laminate m2" && scopeRow.service === "Laminated flooring") return total + calc.materialQuantity;
    if (row.source === "PVC ceiling m2" && scopeRow.service === "PVC ceiling") return total + calc.materialQuantity;
    if (row.source === "Welding qty" && scopeRow.service === "Welding") return total + calc.materialQuantity;
    if (row.source === "All measured m2" && scopeRow.unit === "m2") return total + calc.materialQuantity;

    return total;
  }, 0);
}

function calculateTotals() {
  const scopeTotals = state.scope.reduce((totals, row) => {
    const calc = calculateScopeRow(row);
    totals.paintMaterials += calc.materialCost;
    totals.labour += calc.labourCost;
    totals.hours += calc.hours;
    totals.area += calc.area;
    totals.quantity += calc.quantity;
    totals.litres += calc.litres;
    return totals;
  }, { paintMaterials: 0, labour: 0, hours: 0, area: 0, quantity: 0, litres: 0 });

  const extrasByCategory = state.extras.reduce((totals, row) => {
    const total = calculateExtraRow(row).total;
    if (row.category === "Labour adjustment") totals.labourAdjustments += total;
    else if (row.category === "Materials") totals.materials += total;
    else totals.extras += total;
    return totals;
  }, { extras: 0, materials: 0, labourAdjustments: 0 });

  const labour = scopeTotals.labour + extrasByCategory.labourAdjustments;
  const paintMaterials = scopeTotals.paintMaterials + extrasByCategory.materials;
  const extras = extrasByCategory.extras;
  const travel = positive(state.settings.travelCost);
  const sundries = (paintMaterials + extras) * percent(state.settings.sundriesPercent);
  const directCost = paintMaterials + labour + extras + travel + sundries;
  const contingency = directCost * percent(state.settings.contingencyPercent);
  const overheadBase = directCost + contingency;
  const jobDays = getQuoteJobDays(scopeTotals.hours);
  const actualOverhead = getActualQuoteOverhead(jobDays);
  const percentageOverhead = overheadBase * percent(state.settings.overheadPercent);
  const overhead = state.settings.useActualOverheads ? actualOverhead : percentageOverhead;
  const profitBase = overheadBase + overhead;
  const profit = profitBase * percent(state.settings.profitPercent);
  const subTotal = profitBase + profit;
  const vat = state.settings.vatEnabled ? subTotal * percent(state.settings.vatPercent) : 0;
  const grandTotal = subTotal + vat;
  const deposit = grandTotal * percent(state.settings.depositPercent);
  const directCostPerM2 = scopeTotals.area ? directCost / scopeTotals.area : 0;
  const exVatPerM2 = scopeTotals.area ? subTotal / scopeTotals.area : 0;
  const incVatPerM2 = scopeTotals.area ? grandTotal / scopeTotals.area : 0;
  return {
    ...scopeTotals,
    paintMaterials,
    labour,
    extras,
    travel,
    sundries,
    directCost,
    contingency,
    actualOverhead,
    percentageOverhead,
    overhead,
    jobDays,
    profit,
    subTotal,
    vat,
    grandTotal,
    deposit,
    directCostPerM2,
    exVatPerM2,
    incVatPerM2
  };
}

function renderQuotePreview(totals) {
  const quoteRows = state.scope.map((row) => {
    const calc = calculateScopeRow(row);
    return `
      <tr>
        <td>${escapeHtml(row.service || "Work")}</td>
        <td>${escapeHtml(row.location || "Area")}</td>
        <td>${escapeHtml(row.surface)}</td>
        <td>${formatNumber(calc.quantity)} ${escapeHtml(calc.unit)}</td>
        <td>${money(calc.unitCost)}</td>
        <td>${money(calc.lineCost)}</td>
      </tr>
    `;
  }).join("");

  const extrasRows = state.extras.length ? state.extras.map((row) => `
    <tr>
      <td>${escapeHtml(row.category)}</td>
      <td>${escapeHtml(row.item || "Extra item")}</td>
      <td>${formatNumber(calculateExtraRow(row).requiredQuantity)} ${escapeHtml(row.unit || "")}</td>
      <td>${formatNumber(calculateExtraRow(row).packages)}</td>
      <td>${money(calculateExtraRow(row).total)}</td>
    </tr>
  `).join("") : "";

  dom.quotePreview.innerHTML = `
    <div class="quote-head">
      <div class="quote-title">
        <h2>Quotation</h2>
        <p>${escapeHtml(state.settings.companyName || "SM Home Painters")}</p>
      </div>
      <div class="quote-meta">
        <strong>${escapeHtml(state.job.quoteNumber || "")}</strong>
        <span>Date: ${formatDate(state.job.quoteDate)}</span>
        <span>Valid until: ${formatDate(state.job.validUntil)}</span>
      </div>
    </div>

    <div class="quote-cols">
      <div class="quote-box">
        <h3>Prepared For</h3>
        <div class="quote-lines">
          <strong>${escapeHtml(state.job.clientName || "Client")}</strong>
          <span>${escapeHtml(state.job.siteAddress || "")}</span>
          <span>${escapeHtml(state.job.clientPhone || "")}</span>
          <span>${escapeHtml(state.job.clientEmail || "")}</span>
        </div>
      </div>
      <div class="quote-box">
        <h3>Prepared By</h3>
        <div class="quote-lines">
          <strong>${escapeHtml(state.settings.companyName || "SM Home Painters")}</strong>
          <span>${escapeHtml(state.settings.companyPhone || "")}</span>
          <span>${escapeHtml(state.settings.companyEmail || "")}</span>
          <span>${escapeHtml(state.settings.companyAddress || "")}</span>
        </div>
      </div>
    </div>

    <section class="quote-section">
      <h3>Project</h3>
      <p>${escapeHtml(state.job.projectType)}${state.job.siteAddress ? ` at ${escapeHtml(state.job.siteAddress)}` : ""}</p>
    </section>

    <section class="quote-section">
      <h3>Work Items</h3>
      <table class="quote-table">
        <thead>
          <tr>
            <th>Service</th>
            <th>Area</th>
            <th>Detail</th>
            <th>Qty</th>
            <th>Rate</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>${quoteRows}</tbody>
      </table>
    </section>

    ${extrasRows ? `
      <section class="quote-section">
        <h3>Extras</h3>
        <table class="quote-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Item</th>
              <th>Qty</th>
              <th>Packs</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>${extrasRows}</tbody>
        </table>
      </section>
    ` : ""}

    <section class="quote-section">
      <h3>Scope Summary</h3>
      <div class="quote-lines">${linesToHtml(state.job.scopeSummary)}</div>
    </section>

    <div class="quote-total-box">
      <div><span>Measured m2</span><strong>${formatNumber(totals.area)} m2</strong></div>
      <div><span>Quote / m2 ex VAT</span><strong>${money(totals.exVatPerM2)}</strong></div>
      <div><span>Subtotal</span><strong>${money(totals.subTotal)}</strong></div>
      <div><span>VAT</span><strong>${money(totals.vat)}</strong></div>
      <div class="quote-final"><span>Total</span><strong>${money(totals.grandTotal)}</strong></div>
      <div><span>Quote / m2 incl VAT</span><strong>${money(totals.incVatPerM2)}</strong></div>
      <div><span>Deposit</span><strong>${money(totals.deposit)}</strong></div>
    </div>

    <section class="quote-section">
      <h3>Exclusions</h3>
      <div class="quote-lines">${linesToHtml(state.job.exclusions)}</div>
    </section>

    <section class="quote-section">
      <h3>Terms</h3>
      <div class="quote-lines">${linesToHtml(state.job.terms)}</div>
    </section>
  `;
}

function renderSavedQuotes() {
  const saved = getSavedQuotes();
  if (!saved.length) {
    dom.savedList.innerHTML = document.getElementById("empty-saved-template").innerHTML;
    return;
  }

  dom.savedList.innerHTML = saved.map((item) => `
    <article class="saved-card">
      <div>
        <h3>${escapeHtml(item.job.quoteNumber || "Quote")} ${item.job.clientName ? `- ${escapeHtml(item.job.clientName)}` : ""}</h3>
        <p>${formatDate(item.job.quoteDate)} | ${money(calculateTotalsForState(item).grandTotal)} | ${escapeHtml(item.job.projectType || "")}</p>
      </div>
      <div class="button-group">
        <button type="button" class="ghost" data-action="load-saved" data-id="${escapeAttr(item.id)}">Load</button>
        <button type="button" class="danger" data-action="delete-saved" data-id="${escapeAttr(item.id)}">Delete</button>
      </div>
    </article>
  `).join("");
}

function calculateTotalsForState(otherState) {
  const current = state;
  state = normalizeState(otherState);
  const totals = calculateTotals();
  state = current;
  return totals;
}

function markDirty() {
  state.updatedAt = new Date().toISOString();
  dom.saveState.textContent = "Saving...";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    dom.saveState.textContent = "Draft saved";
  }, 250);
}

function saveCurrentQuote() {
  const saved = getSavedQuotes();
  const id = state.id || cryptoId();
  state.id = id;
  const snapshot = normalizeState(JSON.parse(JSON.stringify(state)));
  snapshot.savedAt = new Date().toISOString();
  const existingIndex = saved.findIndex((item) => item.id === id || item.job.quoteNumber === snapshot.job.quoteNumber);
  if (existingIndex >= 0) saved[existingIndex] = snapshot;
  else saved.unshift(snapshot);

  localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  dom.saveState.textContent = "Quote saved";
  renderSavedQuotes();
}

function getSavedQuotes() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
    return Array.isArray(saved) ? saved.map(normalizeState) : [];
  } catch {
    return [];
  }
}

function loadSavedQuote(id) {
  const saved = getSavedQuotes();
  const quote = saved.find((item) => item.id === id);
  if (!quote) return;
  state = normalizeState(JSON.parse(JSON.stringify(quote)));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  bindStaticFields();
  renderScopeRows();
  renderExtraRows();
  refreshOutputs();
  showTab("estimate");
  dom.saveState.textContent = "Loaded";
}

function deleteSavedQuote(id) {
  const saved = getSavedQuotes().filter((item) => item.id !== id);
  localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
  renderSavedQuotes();
}

function newQuote() {
  const keepSettings = state.settings;
  state = defaultState();
  state.settings = keepSettings;
  bindStaticFields();
  renderScopeRows();
  renderExtraRows();
  markDirty();
  refreshOutputs();
  showTab("estimate");
}

function exportJson() {
  const fileName = `${(state.job.quoteNumber || "quote").replace(/[^a-z0-9-]+/gi, "-")}.json`;
  downloadFile(fileName, JSON.stringify(state, null, 2), "application/json");
}

function importQuoteFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      state = normalizeState(JSON.parse(reader.result));
      bindStaticFields();
      renderScopeRows();
      renderExtraRows();
      markDirty();
      refreshOutputs();
      showTab("estimate");
    } catch {
      alert("That quote file could not be imported.");
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

function printQuote() {
  showTab("preview");
  setTimeout(() => window.print(), 80);
}

function showTab(id) {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.classList.toggle("is-active", tab.dataset.tab === id);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("is-active", panel.id === id);
  });
}

function textInput(list, row, key) {
  return `<input data-list="${list}" data-id="${escapeAttr(row.id)}" data-key="${key}" value="${escapeAttr(row[key])}" autocomplete="off" />`;
}

function numberInput(list, row, key, step) {
  return `<input type="number" min="0" step="${step}" data-list="${list}" data-id="${escapeAttr(row.id)}" data-key="${key}" value="${escapeAttr(row[key])}" />`;
}

function selectInput(list, row, key, options) {
  return `
    <select data-list="${list}" data-id="${escapeAttr(row.id)}" data-key="${key}">
      ${options.map((option) => `<option${row[key] === option ? " selected" : ""}>${escapeHtml(option)}</option>`).join("")}
    </select>
  `;
}

function setInputValue(field, value) {
  if (field.type === "checkbox") field.checked = Boolean(value);
  else field.value = value ?? "";
}

function readInputValue(field) {
  if (field.type === "checkbox") return field.checked;
  if (field.type === "number") return Number(field.value || 0);
  return field.value;
}

function getByPath(object, path) {
  return path.split(".").reduce((value, key) => value?.[key], object);
}

function setByPath(object, path, value) {
  const parts = path.split(".");
  const finalKey = parts.pop();
  const target = parts.reduce((current, key) => current[key], object);
  target[finalKey] = value;
}

function setCalc(type, id, value) {
  const element = document.querySelector(`[data-calc="${type}"][data-id="${CSS.escape(id)}"]`);
  if (element) element.textContent = value;
}

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

function positive(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : 0;
}

function percent(value) {
  return positive(value) / 100;
}

function money(value) {
  const currency = state.settings.currency || "ZAR";
  const locale = currency === "ZAR" ? "en-ZA" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Number.isFinite(value) ? value : 0);
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-ZA", {
    maximumFractionDigits: 1
  }).format(Number.isFinite(Number(value)) ? Number(value) : 0);
}

function roundMoney(value) {
  return (Math.round((Number(value) || 0) * 100) / 100).toFixed(2);
}

function roundHalfDay(value) {
  return (Math.round((Number(value) || 0) * 2) / 2).toFixed(1);
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-ZA", {
    year: "numeric",
    month: "short",
    day: "2-digit"
  }).format(date);
}

function dateString(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function nextQuoteNumber() {
  const today = dateString(new Date()).replaceAll("-", "");
  let count = 1;
  try {
    count = (JSON.parse(localStorage.getItem(SAVED_KEY) || "[]").length || 0) + 1;
  } catch {
    count = 1;
  }
  return `SM-${today}-${String(count).padStart(3, "0")}`;
}

function nextAreaName() {
  return `Area ${state.scope.length + 1}`;
}

function cryptoId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value);
}

function linesToHtml(value) {
  const lines = String(value || "").split(/\r?\n/).filter(Boolean);
  if (!lines.length) return "<span></span>";
  return lines.map((line) => `<span>${escapeHtml(line)}</span>`).join("");
}

function downloadFile(fileName, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
