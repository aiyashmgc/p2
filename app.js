// MGC Pricing — Vanilla JS (v2)
// New: Theme palette controls, PDF/PNG export, sticky header+first column,
// 4 Work Types with per-type formulas & labour, tiny comments, per-area Work Type.
// Autosaves to localStorage every second.

const STORAGE_KEY = "mgc-pricing-vanilla-v2";

const MATERIAL_KEYS = [
  "giChannel","puttyPack","wallFiller20L","gypsumScrews1000","hiltyScrew","wallPlug","rivetScrewBox","lChannel"
];

const WORK_TYPES = {
  slabCeiling: "Gypsum Ceiling — Slab",
  heightRoofCeiling: "Gypsum Ceiling — Height Roof",
  partitionSingle: "Gypsum Partition — Single",
  partitionDouble: "Gypsum Partition — Double",
};

function makeDefaultMaterialFormulas() {
  return {
    giChannel:        { label: "GI Channel (piece)",          formulaType: "per_sqft",   coeff: 0, wastePct: 0, rounding: "ceil", packSize: 1 },
    puttyPack:        { label: "Putty Pack",                   formulaType: "per_sqft",   coeff: 0, wastePct: 0, rounding: "ceil", packSize: 1 },
    wallFiller20L:    { label: "Wall Filler (20L)",            formulaType: "per_sqft",   coeff: 0, wastePct: 0, rounding: "ceil", packSize: 1 },
    gypsumScrews1000: { label: "Gypsum Screws (1000 pcs)",     formulaType: "per_sqft",   coeff: 0, wastePct: 0, rounding: "ceil", packSize: 1 },
    hiltyScrew:       { label: "Hilty Screw (piece)",          formulaType: "per_sqft",   coeff: 0, wastePct: 0, rounding: "ceil", packSize: 1 },
    wallPlug:         { label: "Wall Plug (piece)",            formulaType: "per_sqft",   coeff: 0, wastePct: 0, rounding: "ceil", packSize: 1 },
    rivetScrewBox:    { label: "Rivet Screws (boxes)",         formulaType: "per_sqft",   coeff: 0, wastePct: 0, rounding: "ceil", packSize: 1 },
    lChannel:         { label: "L Channel",                    formulaType: "per_sqft",   coeff: 0, wastePct: 0, rounding: "ceil", packSize: 1 },
  };
}

function makeDefaultWorkTypes() {
  return {
    slabCeiling: {
      label: WORK_TYPES.slabCeiling,
      labour: { gypsumPerSqft: 0, puttyPerSqft: 0 },
      materialFormulas: makeDefaultMaterialFormulas(),
    },
    heightRoofCeiling: {
      label: WORK_TYPES.heightRoofCeiling,
      labour: { gypsumPerSqft: 0, puttyPerSqft: 0 },
      materialFormulas: makeDefaultMaterialFormulas(),
    },
    partitionSingle: {
      label: WORK_TYPES.partitionSingle,
      labour: { gypsumPerSqft: 0, puttyPerSqft: 0 },
      materialFormulas: makeDefaultMaterialFormulas(),
    },
    partitionDouble: {
      label: WORK_TYPES.partitionDouble,
      labour: { gypsumPerSqft: 0, puttyPerSqft: 0 },
      materialFormulas: makeDefaultMaterialFormulas(),
    },
  };
}

const defaultState = {
  ui: { previewType: "slabCeiling" },
  theme: { primary: "#5b7cfa", bg: "#0b1020", card: "#0f1428", text: "#e6e8ef", muted: "#9aa4c0", border: "#1e2442" },
  projectName: "",
  unitPrices: {
    gypsumBoard: 0,
    giChannel: 0,
    puttyPack: 0,
    wallFiller20L: 0,
    gypsumScrews1000: 0,
    hiltyScrew: 0,
    wallPlug: 0,
    rivetScrewBox: 0,
    lChannel: 0,
  },
  board: { sqftPerBoard: 32, wastePct: 0, rounding: "ceil" },
  workTypes: makeDefaultWorkTypes(),
  transportCfg: { autoTrips: false, capacityBoardsPerTrip: 0 },
  productivity: { autoDays: false, sqftPerTeamPerDay: 0, numGypsumTeams: 0, numPuttyTeams: 0 },
  tax: { taxPct: 0, applyOn: "subtotal" },
  project: { transportPerTrip: 0, transportTrips: 0, dailyExpenses: 0, days: 0, otherCosts: 0, profitMarginPct: 0 },
  areas: [blankArea()],
};

function blankArea() {
  return { id: crypto.randomUUID(), areaName: "", workType: "slabCeiling", teamName: "", notes: "", sqft: 0, perimeterFt: 0, itemCount: 0 };
}

let state = loadState() || defaultState;

// ---------- Utilities ----------
const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));
const toNum = (v) => Number(v || 0);
const fmt = (n) => isNaN(n) ? "0" : Number(n).toLocaleString();

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    const ts = new Date();
    $("#save-indicator").textContent = "Saved " + ts.toLocaleTimeString();
  } catch (e) {
    console.error("Save failed", e);
    $("#save-indicator").textContent = "Save failed (storage full?)";
  }
}
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.warn("No saved state");
    return null;
  }
}
function setByPath(obj, path, value) {
  const parts = path.split(".");
  let ref = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i];
    if (!(k in ref)) ref[k] = {};
    ref = ref[k];
  }
  ref[parts[parts.length - 1]] = value;
}
function getByPath(obj, path) {
  const parts = path.split(".");
  let ref = obj;
  for (let k of parts) {
    if (ref == null) return undefined;
    ref = ref[k];
  }
  return ref;
}
function applyTheme() {
  const r = document.documentElement;
  const t = state.theme || {};
  r.style.setProperty("--bg", t.bg || "#0b1020");
  r.style.setProperty("--card", t.card || "#0f1428");
  r.style.setProperty("--text", t.text || "#e6e8ef");
  r.style.setProperty("--muted", t.muted || "#9aa4c0");
  r.style.setProperty("--border", t.border || "#1e2442");
  r.style.setProperty("--primary", t.primary || "#5b7cfa");
  r.style.setProperty("--primary-ghost", (t.primary || "#5b7cfa") + "1a");
}

// Waste + rounding helper
function withWasteAndRounding(raw, wastePct, rounding, packSize=0) {
  let q = toNum(raw) * (1 + toNum(wastePct) / 100);
  if (rounding === "ceil") {
    if (toNum(packSize) > 0) return Math.ceil(q / toNum(packSize)) * toNum(packSize);
    return Math.ceil(q);
  }
  return q;
}

function calcBoards(sqft) {
  const rawBoards = toNum(sqft) / toNum(state.board.sqftPerBoard || 32);
  return withWasteAndRounding(rawBoards, state.board.wastePct, state.board.rounding, 1);
}

function qtyFromFormula(rule, ctx) {
  const c = toNum(rule.coeff);
  switch (rule.formulaType) {
    case "per_sqft": return toNum(ctx.sqft) * c;
    case "per_board": return toNum(ctx.boards) * c;
    case "perimeter_ft": return toNum(ctx.perimeterFt) * c;
    case "per_area_fixed": return toNum(ctx.areas) * c;
    default: return 0;
  }
}

function computeMaterialQtysUsing(rules, ctx) {
  const out = {};
  for (const key of MATERIAL_KEYS) {
    const rule = rules[key];
    const raw = qtyFromFormula(rule, ctx);
    out[key] = withWasteAndRounding(raw, rule.wastePct, rule.rounding, rule.packSize);
  }
  return out;
}

// ---------- Rendering ----------

function bindInputs() {
  // Generic data-model binder
  $$("[data-model]").forEach((el) => {
    const path = el.getAttribute("data-model");
    // Init value
    if (el.type === "checkbox") {
      el.checked = !!getByPath(state, path);
    } else {
      const v = getByPath(state, path);
      if (el.tagName === "SELECT") el.value = v ?? "";
      else el.value = v ?? "";
    }
    // Change handler
    const handler = () => {
      let val;
      if (el.type === "checkbox") val = el.checked;
      else if (el.type === "number") val = el.value === "" ? "" : el.value;
      else val = el.value;
      setByPath(state, path, val);
      render(); // re-render on every input change
    };
    el.addEventListener("input", handler);
    el.addEventListener("change", handler);
  });
}

function renderAreas() {
  const body = $("#areas-body");
  body.innerHTML = "";
  state.areas.forEach((a) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="sticky-col"><input class="input" value="${a.areaName || ""}" /></td>
      <td>
        <select class="input">
          <option value="slabCeiling">${WORK_TYPES.slabCeiling}</option>
          <option value="heightRoofCeiling">${WORK_TYPES.heightRoofCeiling}</option>
          <option value="partitionSingle">${WORK_TYPES.partitionSingle}</option>
          <option value="partitionDouble">${WORK_TYPES.partitionDouble}</option>
        </select>
      </td>
      <td><input class="input" value="${a.teamName || ""}" /></td>
      <td><input class="input" value="${a.notes || ""}" /></td>
      <td class="right"><input class="input right" type="number" step="any" value="${a.sqft || 0}" /></td>
      <td class="right"><input class="input right" type="number" step="any" value="${a.perimeterFt || 0}" /></td>
      <td class="right"><input class="input right" type="number" step="any" value="${a.itemCount || 0}" /></td>
      <td class="area-actions"><button class="icon-btn danger">Remove</button></td>
    `;
    const [iArea, iWorkType, iTeam, iNotes, iSqft, iPerim, iCount] = $$("input, select", tr);
    iArea.addEventListener("input", () => { a.areaName = iArea.value; render(); });
    iWorkType.value = a.workType || "slabCeiling";
    iWorkType.addEventListener("change", () => { a.workType = iWorkType.value; render(); });
    iTeam.addEventListener("input", () => { a.teamName = iTeam.value; render(); });
    iNotes.addEventListener("input", () => { a.notes = iNotes.value; render(); });
    iSqft.addEventListener("input", () => { a.sqft = iSqft.value; render(); });
    iPerim.addEventListener("input", () => { a.perimeterFt = iPerim.value; render(); });
    iCount.addEventListener("input", () => { a.itemCount = iCount.value; render(); });
    $("button", tr).addEventListener("click", () => {
      state.areas = state.areas.filter((x) => x.id !== a.id);
      render();
    });
    body.appendChild(tr);
  });
}

function renderWorkTypeEditors() {
  const wrap = $("#worktype-editors");
  wrap.innerHTML = "";
  for (const [key, wt] of Object.entries(state.workTypes)) {
    const div = document.createElement("div");
    div.className = "card";
    div.style.marginBottom = "12px";
    div.innerHTML = `
      <div class="row between vcenter">
        <b>${wt.label}</b>
      </div>
      <div class="grid-3">
        <div>
          <div class="tiny muted">Per-SqFt Labour for this type</div>
          <label class="field"><span>Gypsum Labour</span><input class="input right" type="number" step="any" data-f="labour.gypsumPerSqft" /></label>
          <label class="field"><span>Putty Labour</span><input class="input right" type="number" step="any" data-f="labour.puttyPerSqft" /></label>
          <div class="tiny muted">Comment: Set 0 if not applicable for this type.</div>
        </div>
        <div class="colspan2">
          <div class="tiny muted">Material Rules for this type — choose basis and set coefficient. Waste % and Rounding (incl. Pack Size) apply after.</div>
          <div data-mrules></div>
        </div>
      </div>
    `;
    // Bind labour
    const labGy = div.querySelector('[data-f="labour.gypsumPerSqft"]');
    const labPu = div.querySelector('[data-f="labour.puttyPerSqft"]');
    labGy.value = wt.labour.gypsumPerSqft;
    labPu.value = wt.labour.puttyPerSqft;
    labGy.addEventListener("input", () => { wt.labour.gypsumPerSqft = labGy.value; render(); });
    labPu.addEventListener("input", () => { wt.labour.puttyPerSqft = labPu.value; render(); });

    // Material rules editor
    const mrWrap = div.querySelector("[data-mrules]");
    for (const [mkey, rule] of Object.entries(wt.materialFormulas)) {
      const row = document.createElement("div");
      row.className = "card";
      row.style.margin = "8px 0";
      const sqft = toNum(state.board.sqftPerBoard || 32);
      const perSqftEq = rule.formulaType === "per_sqft" ? toNum(rule.coeff) : rule.formulaType === "per_board" ? toNum(rule.coeff) / sqft : 0;
      row.innerHTML = `
        <div class="row between vcenter">
          <div><b>${rule.label || mkey}</b> <span class="tiny muted">≈ ${perSqftEq} / SqFt (base)</span></div>
        </div>
        <div class="grid-3">
          <label class="field"><span>Formula Type</span>
            <select class="input" data-f="formulaType">
              <option value="per_sqft">Per SqFt</option>
              <option value="per_board">Per Board</option>
              <option value="perimeter_ft">Per Perimeter Ft</option>
              <option value="per_area_fixed">Per Area (fixed)</option>
            </select>
          </label>
          <label class="field"><span class="coeff-label">Coeff</span><input class="input right" type="number" step="any" data-f="coeff" /></label>
          <label class="field"><span>Waste %</span><input class="input right" type="number" step="any" data-f="wastePct" /></label>
          <label class="field"><span>Rounding</span>
            <select class="input" data-f="rounding">
              <option value="none">None</option>
              <option value="ceil">Round Up</option>
            </select>
          </label>
          <label class="field"><span>Pack Size</span><input class="input right" type="number" step="any" data-f="packSize" /></label>
        </div>
        <div class="tiny muted">Comment: If items come in boxes (e.g., screws), set Pack Size and Rounding to Round Up.</div>
      `;
      // Bind existing values
      row.querySelector('[data-f="formulaType"]').value = rule.formulaType;
      row.querySelector('[data-f="coeff"]').value = rule.coeff;
      row.querySelector('[data-f="wastePct"]').value = rule.wastePct;
      row.querySelector('[data-f="rounding"]').value = rule.rounding;
      row.querySelector('[data-f="packSize"]').value = rule.packSize;

      const coeffLabel = row.querySelector(".coeff-label");
      const updateCoeffLabel = () => {
        const t = row.querySelector('[data-f="formulaType"]').value;
        coeffLabel.textContent = t === "per_sqft" ? "Coeff (per SqFt)" : t === "per_board" ? "Coeff (per Board)" : t === "perimeter_ft" ? "Coeff (per Ft)" : "Coeff (per Area)";
      };
      updateCoeffLabel();

      $$("[data-f]", row).forEach((el) => {
        el.addEventListener("input", () => {
          const f = el.getAttribute("data-f");
          wt.materialFormulas[mkey][f] = el.tagName === "SELECT" ? el.value : el.value;
          render();
        });
        el.addEventListener("change", () => {
          if (el.getAttribute("data-f") === "formulaType") updateCoeffLabel();
        });
      });

      mrWrap.appendChild(row);
    }

    wrap.appendChild(div);
  }
}

function renderDerivedMultipliers() {
  const tkey = state.ui.previewType || "slabCeiling";
  const rules = state.workTypes[tkey].materialFormulas;
  const s = toNum(state.board.sqftPerBoard || 32);
  const d = {};
  for (const k of MATERIAL_KEYS) {
    const rule = rules[k];
    if (rule.formulaType === "per_sqft") d[k] = toNum(rule.coeff);
    else if (rule.formulaType === "per_board") d[k] = toNum(rule.coeff) / (s || 1);
    else d[k] = 0;
  }
  $("#d_giChannel").textContent = d.giChannel || 0;
  $("#d_puttyPack").textContent = d.puttyPack || 0;
  $("#d_wallFiller20L").textContent = d.wallFiller20L || 0;
  $("#d_gypsumScrews1000").textContent = d.gypsumScrews1000 || 0;
  $("#d_hiltyScrew").textContent = d.hiltyScrew || 0;
  $("#d_wallPlug").textContent = d.wallPlug || 0;
  $("#d_rivetScrewBox").textContent = d.rivetScrewBox || 0;
  $("#d_lChannel").textContent = d.lChannel || 0;
}

function computeAggregate() {
  let sumSqft = 0;
  let sumPerimeterFt = 0;
  let countAreas = state.areas.length;
  let sumBoards = 0;
  const qtyTotals = { giChannel:0, puttyPack:0, wallFiller20L:0, gypsumScrews1000:0, hiltyScrew:0, wallPlug:0, rivetScrewBox:0, lChannel:0 };
  let materialCost = 0;
  let labourCost = 0;

  state.areas.forEach((a) => {
    const sqft = toNum(a.sqft);
    const perimeterFt = toNum(a.perimeterFt);
    const boards = calcBoards(sqft);
    const wt = state.workTypes[a.workType] || state.workTypes.slabCeiling;
    const qty = computeMaterialQtysUsing(wt.materialFormulas, { sqft, boards, perimeterFt, areas: 1 });

    sumSqft += sqft;
    sumPerimeterFt += perimeterFt;
    sumBoards += boards;

    const matCostA = boards * toNum(state.unitPrices.gypsumBoard) + MATERIAL_KEYS.reduce((acc, k) => acc + toNum(qty[k]) * toNum(state.unitPrices[k]), 0);
    const labCostA = sqft * (toNum(wt.labour.gypsumPerSqft) + toNum(wt.labour.puttyPerSqft));

    materialCost += matCostA;
    labourCost += labCostA;

    // sum qtys
    for (const k of MATERIAL_KEYS) qtyTotals[k] += toNum(qty[k]);
  });

  // Auto trips/days
  const trips = state.transportCfg.autoTrips && toNum(state.transportCfg.capacityBoardsPerTrip) > 0
    ? Math.ceil(toNum(sumBoards) / toNum(state.transportCfg.capacityBoardsPerTrip))
    : toNum(state.project.transportTrips);
  const days = state.productivity.autoDays && toNum(state.productivity.sqftPerTeamPerDay) > 0
    ? Math.ceil(toNum(sumSqft) / (toNum(state.productivity.sqftPerTeamPerDay) * Math.max(1, toNum(state.productivity.numGypsumTeams) + toNum(state.productivity.numPuttyTeams))))
    : toNum(state.project.days);

  // Reflect auto labels/disable
  $("#trips-label").textContent = state.transportCfg.autoTrips ? "Trips (auto)" : "Trips (manual)";
  $("#days-label").textContent = state.productivity.autoDays ? "Days (auto)" : "Days (manual)";
  $("#trips-input").disabled = !!state.transportCfg.autoTrips;
  $("#days-input").disabled = !!state.productivity.autoDays;
  if (state.transportCfg.autoTrips) $("#trips-input").value = trips;
  if (state.productivity.autoDays) $("#days-input").value = days;

  const transportCost = toNum(state.project.transportPerTrip) * trips;
  const dailyCost = toNum(state.project.dailyExpenses) * days;
  const otherCosts = toNum(state.project.otherCosts);

  const subtotal = materialCost + labourCost + transportCost + dailyCost + otherCosts;
  const profit = subtotal * (toNum(state.project.profitMarginPct) / 100);
  const preTax = subtotal + profit;
  const taxBase = state.tax.applyOn === "grandBeforeTax" ? preTax : subtotal;
  const taxAmt = toNum(state.tax.taxPct) > 0 ? taxBase * (toNum(state.tax.taxPct) / 100) : 0;
  const grandTotal = preTax + taxAmt;

  return { sumSqft, sumPerimeterFt, countAreas, boards: sumBoards, qty: qtyTotals, materialCost, labourCost, transportCost, dailyCost, otherCosts, subtotal, profit, taxAmt, grandTotal, trips, days };
}

function renderKPIs(agg) {
  $("#k_total_sqft").textContent = fmt(agg.sumSqft) + " sq.ft";
  $("#k_boards").textContent = fmt(agg.boards);
  $("#k_material_cost").textContent = "Rs. " + fmt(agg.materialCost);
  $("#k_labour_cost").textContent = "Rs. " + fmt(agg.labourCost);
  $("#k_trans_daily").textContent = "Rs. " + fmt(agg.transportCost + agg.dailyCost);
  $("#k_other_costs").textContent = "Rs. " + fmt(agg.otherCosts);
  $("#k_subtotal").textContent = "Rs. " + fmt(agg.subtotal);
  $("#k_profit").textContent = "Rs. " + fmt(agg.profit);
  $("#k_tax").textContent = "Rs. " + fmt(agg.taxAmt);
  $("#k_grand").textContent = "Rs. " + fmt(agg.grandTotal);
}

function renderAreaBreakdown() {
  const body = $("#area-breakdown-body");
  body.innerHTML = "";
  state.areas.forEach((a) => {
    const sqft = toNum(a.sqft);
    const perimeterFt = toNum(a.perimeterFt);
    const boards = calcBoards(sqft);
    const wt = state.workTypes[a.workType] || state.workTypes.slabCeiling;
    const qty = computeMaterialQtysUsing(wt.materialFormulas, { sqft, boards, perimeterFt, areas: 1 });
    const materialsCost = boards * toNum(state.unitPrices.gypsumBoard) + Object.entries(qty).reduce((acc, [k, v]) => acc + toNum(v) * toNum(state.unitPrices[k]), 0);
    const labourCost = sqft * (toNum(wt.labour.gypsumPerSqft) + toNum(wt.labour.puttyPerSqft));
    const total = materialsCost + labourCost;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="sticky-col">${a.areaName || "—"}</td>
      <td>${WORK_TYPES[a.workType] || "—"}</td>
      <td>${a.teamName || "—"}</td>
      <td>${a.notes || ""}</td>
      <td class="right">${fmt(sqft)}</td>
      <td class="right">${fmt(boards)}</td>
      <td class="right">${fmt(materialsCost)}</td>
      <td class="right">${fmt(labourCost)}</td>
      <td class="right"><b>${fmt(total)}</b></td>
    `;
    body.appendChild(tr);
  });
}

function renderPurchaseList(agg) {
  const body = $("#purchase-list-body");
  body.innerHTML = "";
  const rows = [
    { label: `Gypsum Board (${state.board.sqftPerBoard} SqFt each)`, qty: agg.boards, unit: state.unitPrices.gypsumBoard },
    { label: "GI Channel (piece)", qty: agg.qty.giChannel, unit: state.unitPrices.giChannel },
    { label: "Putty Pack", qty: agg.qty.puttyPack, unit: state.unitPrices.puttyPack },
    { label: "Wall Filler (20L)", qty: agg.qty.wallFiller20L, unit: state.unitPrices.wallFiller20L },
    { label: "Gypsum Screws (1000 pcs)", qty: agg.qty.gypsumScrews1000, unit: state.unitPrices.gypsumScrews1000 },
    { label: "Hilty Screw (piece)", qty: agg.qty.hiltyScrew, unit: state.unitPrices.hiltyScrew },
    { label: "Wall Plug (piece)", qty: agg.qty.wallPlug, unit: state.unitPrices.wallPlug },
    { label: "Rivet Screws (boxes)", qty: agg.qty.rivetScrewBox, unit: state.unitPrices.rivetScrewBox },
    { label: "L Channel", qty: agg.qty.lChannel, unit: state.unitPrices.lChannel },
  ];
  rows.forEach(r => {
    const tr = document.createElement("tr");
    const total = toNum(r.qty) * toNum(r.unit);
    tr.innerHTML = `
      <td class="sticky-col">${r.label}</td>
      <td class="right">${toNum(r.qty).toFixed(2)}</td>
      <td class="right">${fmt(r.unit)}</td>
      <td class="right">${fmt(total)}</td>
    `;
    body.appendChild(tr);
  });
}

// ---------- Export ----------
async function exportPNG() {
  const node = document.getElementById("export-root");
  const canvas = await html2canvas(node, { scale: 2, useCORS: true });
  const dataUrl = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = (state.projectName || "mgc-pricing") + ".png";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

async function exportPDF() {
  const node = document.getElementById("export-root");
  const canvas = await html2canvas(node, { scale: 2, useCORS: true });
  const imgData = canvas.toDataURL("image/png");
  const pdf = new window.jspdf.jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const imgWidth = pageWidth;
  const imgHeight = canvas.height * (imgWidth / canvas.width);

  let heightLeft = imgHeight;
  let position = 0;

  pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
  heightLeft -= pageHeight;

  while (heightLeft > 0) {
    pdf.addPage();
    position = heightLeft - imgHeight;
    pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;
  }

  pdf.save((state.projectName || "mgc-pricing") + ".pdf");
}

// ---------- Main render ----------
function render() {
  // ensure at least one area
  if (!state.areas.length) state.areas.push(blankArea());

  // apply theme
  applyTheme();

  // push bound inputs current values (in case of programmatic changes)
  $$("[data-model]").forEach((el) => {
    const path = el.getAttribute("data-model");
    const v = getByPath(state, path);
    if (el.type === "checkbox") el.checked = !!v;
    else if (el.tagName === "SELECT") el.value = v ?? "";
    else el.value = v ?? "";
  });

  renderAreas();
  renderWorkTypeEditors();
  renderDerivedMultipliers();

  const agg = computeAggregate();
  renderKPIs(agg);
  renderAreaBreakdown();
  renderPurchaseList(agg);
}

// ---------- Event wiring ----------
window.addEventListener("DOMContentLoaded", () => {
  bindInputs();
  render();

  // Add area
  $("#add-area").addEventListener("click", () => {
    state.areas.push(blankArea());
    render();
  });

  // Formula setup modal
  const modal = $("#setup-modal");
  $("#open-setup").addEventListener("click", () => modal.classList.remove("hidden"));
  $$("[data-close]", modal).forEach(el => el.addEventListener("click", () => modal.classList.add("hidden")));

  // Clear storage
  $("#clear-storage").addEventListener("click", () => {
    if (confirm("Clear all saved data?")) {
      localStorage.removeItem(STORAGE_KEY);
      state = JSON.parse(JSON.stringify(defaultState));
      render();
      saveState();
    }
  });

  // Export
  $("#export-png").addEventListener("click", exportPNG);
  $("#export-pdf").addEventListener("click", exportPDF);

  // Autosave every second
  setInterval(saveState, 1000);
  window.addEventListener("beforeunload", saveState);
});
