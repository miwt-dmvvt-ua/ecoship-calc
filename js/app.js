import { initGlossary } from './glossary.js';
import { initUI } from './ui.js';
import { initEco } from './eco.js';
import { initRegistry } from './registry.js';
import {
  calcEEDICore, calcCIICore, calcFuelEUCore,
  calcMRVCore, calcIWTCore, calcSulfurCore, calcNOxLimit,
  seempRequiredSeries, seempCapRequired, SEEMP_MEASURES_CATALOGUE,
  buildCompliancePackage
} from './engine.js';

let MATRIX_DATA = [];
let SHIP_PARAMS = null;
let EF_DATA = null;
let METHODOLOGIES_DATA = [];
let ciiChartInstance = null;
let fueleuChartInstance = null;

const PRESETS = {
  panamax: {
    name: 'Балкер Panamax 75 000 DWT',
    type: 'bulk', cap: 75000, pme: 9500, pae: 650, vref: 14.2, sfcMe: 168, sfcAe: 205, peff: 0, red: 20, fuelCf: '3.114',
    ciiFc: 5800, ciiDist: 65000, mrvFc: 1200, mrvDist: 5200, mrvCargo: 65000,
    iwtFc: 18, iwtCargo: 3000, iwtDist: 850, noxRpm: 105,
    fuels: [{ id: 'vlsfo', mass: 1200 }]
  },
  handysize: {
    name: 'Балкер Handysize 32 000 DWT',
    type: 'bulk', cap: 32000, pme: 6200, pae: 450, vref: 13.5, sfcMe: 172, sfcAe: 208, peff: 0, red: 20, fuelCf: '3.114',
    ciiFc: 3400, ciiDist: 52000, mrvFc: 720, mrvDist: 4100, mrvCargo: 28000,
    iwtFc: 18, iwtCargo: 3000, iwtDist: 850, noxRpm: 125,
    fuels: [{ id: 'vlsfo', mass: 720 }]
  },
  capesize: {
    name: 'Балкер Capesize 180 000 DWT',
    type: 'bulk', cap: 180000, pme: 16800, pae: 900, vref: 14.5, sfcMe: 164, sfcAe: 200, peff: 400, red: 20, fuelCf: '3.114',
    ciiFc: 11200, ciiDist: 78000, mrvFc: 2300, mrvDist: 6200, mrvCargo: 162000,
    iwtFc: 18, iwtCargo: 3000, iwtDist: 850, noxRpm: 92,
    fuels: [{ id: 'vlsfo', mass: 2300 }]
  },
  container: {
    name: 'Контейнеровоз 4 500 TEU',
    type: 'container', cap: 52000, pme: 31000, pae: 2400, vref: 21.5, sfcMe: 165, sfcAe: 200, peff: 500, red: 30, fuelCf: '3.114',
    ciiFc: 18500, ciiDist: 92000, mrvFc: 3100, mrvDist: 8400, mrvCargo: 42000,
    iwtFc: 18, iwtCargo: 3000, iwtDist: 850, noxRpm: 104,
    fuels: [{ id: 'vlsfo', mass: 2600 }, { id: 'b100', mass: 500 }]
  },
  feeder: {
    name: 'Фідерний контейнеровоз 1 400 TEU',
    type: 'container', cap: 18500, pme: 11500, pae: 950, vref: 18.5, sfcMe: 171, sfcAe: 206, peff: 0, red: 25, fuelCf: '3.206',
    ciiFc: 7400, ciiDist: 68000, mrvFc: 1100, mrvDist: 3800, mrvCargo: 14000,
    iwtFc: 18, iwtCargo: 3000, iwtDist: 850, noxRpm: 138,
    fuels: [{ id: 'mgo', mass: 1100 }]
  },
  tanker: {
    name: 'Танкер MR 50 000 DWT',
    type: 'tanker', cap: 50000, pme: 7800, pae: 580, vref: 14.0, sfcMe: 170, sfcAe: 205, peff: 0, red: 20, fuelCf: '3.114',
    ciiFc: 4600, ciiDist: 58000, mrvFc: 950, mrvDist: 4800, mrvCargo: 44000,
    iwtFc: 18, iwtCargo: 3000, iwtDist: 850, noxRpm: 127,
    fuels: [{ id: 'mgo', mass: 950 }]
  },
  vlcc: {
    name: 'Танкер VLCC 300 000 DWT',
    type: 'tanker', cap: 300000, pme: 22500, pae: 1100, vref: 15.2, sfcMe: 162, sfcAe: 198, peff: 600, red: 20, fuelCf: '3.114',
    ciiFc: 16400, ciiDist: 82000, mrvFc: 3400, mrvDist: 7500, mrvCargo: 270000,
    iwtFc: 18, iwtCargo: 3000, iwtDist: 850, noxRpm: 84,
    fuels: [{ id: 'vlsfo', mass: 3400 }]
  },
  lng: {
    name: 'Газовоз LNG 174 000 м³',
    type: 'lng', cap: 92000, pme: 26500, pae: 1800, vref: 19.5, sfcMe: 158, sfcAe: 190, peff: 0, red: 30, fuelCf: '2.750',
    ciiFc: 14200, ciiDist: 86000, mrvFc: 2500, mrvDist: 6900, mrvCargo: 76000,
    iwtFc: 18, iwtCargo: 3000, iwtDist: 850, noxRpm: 98,
    fuels: [{ id: 'lng', mass: 2500 }]
  },
  roro: {
    name: 'Ро-Ро вантажний (Ro-Ro Cargo) 14 000 DWT',
    type: 'roro', cap: 14000, pme: 13200, pae: 1050, vref: 19.0, sfcMe: 174, sfcAe: 205, peff: 0, red: 20, fuelCf: '3.206',
    ciiFc: 8200, ciiDist: 64000, mrvFc: 1400, mrvDist: 4200, mrvCargo: 9500,
    iwtFc: 18, iwtCargo: 3000, iwtDist: 850, noxRpm: 450,
    fuels: [{ id: 'mgo', mass: 1400 }]
  },
  general: {
    name: 'Суховантаж (General Cargo) 9 500 DWT',
    type: 'general', cap: 9500, pme: 3600, pae: 320, vref: 12.8, sfcMe: 180, sfcAe: 210, peff: 0, red: 15, fuelCf: '3.206',
    ciiFc: 1850, ciiDist: 42000, mrvFc: 340, mrvDist: 2600, mrvCargo: 8200,
    iwtFc: 18, iwtCargo: 3000, iwtDist: 850, noxRpm: 600,
    fuels: [{ id: 'mgo', mass: 340 }]
  },
  iwt: {
    name: 'Річковий суховантаж (IWT) 3 000 т',
    type: 'general', cap: 3000, pme: 1200, pae: 120, vref: 10.5, sfcMe: 195, sfcAe: 215, peff: 0, red: 15, fuelCf: '3.206',
    ciiFc: 320, ciiDist: 18000, mrvFc: 45, mrvDist: 1200, mrvCargo: 2800,
    iwtFc: 18, iwtCargo: 3000, iwtDist: 850, noxRpm: 1500,
    fuels: [{ id: 'mgo', mass: 120 }]
  }
};

function showToast(msg, type = 'success') {
  const c = document.getElementById('toast-container');
  const el = document.createElement('div');
  const bg = type === 'success' ? 'bg-navy-900 border-teal-sea' : 'bg-rose-700 border-rose-400';
  el.className = `${bg} text-white text-xs font-medium px-4 py-3 rounded-xl shadow-lg border-l-4 transition-all duration-300`;
  el.textContent = msg;
  c.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 2800);
}

function fmt(n, d = 2) {
  return Number.isFinite(n) ? n.toLocaleString('uk-UA', { minimumFractionDigits: d, maximumFractionDigits: d }) : '0.00';
}

const tabTitles = {
  registry: ['Реєстр суден і розрахунків', 'Збереження, пошук, експорт та резервні копії'],
  dashboard: ['Огляд та Довідник нормативів', 'Зведена панель показників вибраного судна та матриця IMO / EU / UA'],
  eedi: ['EEDI / EEXI (MARPOL Annex VI)', 'Індекси конструктивної енергоефективності та обмеження потужності (EPL / ShaPoLi)'],
  cii: ['CII — Carbon Intensity Indicator', 'AER з корекціями MEPC.355(78), рейтинги A–E, Z-factors до 2030'],
  fueleu: ['FuelEU Maritime & IMO LCA', 'WtW інтенсивність, compliance balance, штраф з ескалацією дефіциту'],
  mrv: ['EU MRV (2015/757) та EU ETS', 'Показники MRV, EUA з 2026 (100% + CH₄/N₂O), scope 50%/100%'],
  iwt: ['IWT — Внутрішні водні шляхи', 'Енергоефективність річкових суден (Закон № 1054-IX, ES-TRIN, Stage V)'],
  sulfur: ['Контроль сірки (ISO 8217:2024)', 'Перевірка відповідності палива за вмістом сірки та розрахунок викидів SOx'],
  nox: ['NOx Technical Code 2008', 'Граничні викиди оксидів азоту для двигунів Tier I, Tier II та Tier III'],
  seemp: ['SEEMP Part III', 'Required CII на 3 роки, CAP, implementation measures, прогноз після заходів'],
  guide: ['Методика та Інструкція', 'Покроковий порядок розрахунку, формули, приклад розрахунку та словник термінів']
};

function updateEEDI() {
  const r = calcEEDICore({
    type: document.getElementById('eedi-ship-type').value,
    cap: parseFloat(document.getElementById('eedi-capacity').value) || 1,
    pme: parseFloat(document.getElementById('eedi-pme').value) || 0,
    pae: parseFloat(document.getElementById('eedi-pae').value) || 0,
    vref: parseFloat(document.getElementById('eedi-vref').value) || 1,
    cf: parseFloat(document.getElementById('eedi-fuel').value) || 3.114,
    sfcMe: parseFloat(document.getElementById('eedi-sfc-me').value) || 0,
    sfcAe: parseFloat(document.getElementById('eedi-sfc-ae').value) || 0,
    peff: parseFloat(document.getElementById('eedi-peff').value) || 0,
    red: parseFloat(document.getElementById('eedi-reduction').value) || 0
  }, SHIP_PARAMS.eediCiiParams);

  document.getElementById('res-eedi-attained').textContent = fmt(r.attained, 2);
  document.getElementById('res-eedi-ref').textContent = fmt(r.refLine, 2);
  document.getElementById('res-eedi-req').textContent = fmt(r.req, 2);
  document.getElementById('kpi-eedi-val').textContent = fmt(r.attained, 2);
  document.getElementById('kpi-eedi-req').textContent = fmt(r.req, 2);

  const vBox = document.getElementById('eedi-verdict-box');
  const badge = document.getElementById('kpi-eedi-badge');
  const eplBox = document.getElementById('eedi-epl-box');
  if (r.pass) {
    vBox.className = 'mt-4 p-4 rounded-xl text-center font-bold text-sm bg-emerald-100 text-emerald-800 border border-emerald-200';
    vBox.textContent = 'Відповідає (PASS)';
    badge.className = 'px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700';
    badge.textContent = 'PASS';
    eplBox.classList.add('hidden');
  } else {
    vBox.className = 'mt-4 p-4 rounded-xl text-center font-bold text-sm bg-rose-100 text-rose-800 border border-rose-200';
    vBox.textContent = 'Не відповідає (FAIL)';
    badge.className = 'px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700';
    badge.textContent = 'FAIL';
    document.getElementById('res-epl-kw').textContent = fmt(r.cutKw, 0);
    document.getElementById('res-epl-pct').textContent = fmt(r.cutPct, 1);
    document.getElementById('res-epl-new').textContent = fmt(r.reqPme, 0);
    eplBox.classList.remove('hidden');
  }
}

function updateCII() {
  const type = document.getElementById('eedi-ship-type').value;
  const year = parseInt(document.getElementById('cii-year').value, 10);
  const corrections = {
    fi: parseFloat(document.getElementById('cii-fi')?.value) || 1,
    fm: parseFloat(document.getElementById('cii-fm')?.value) || 1,
    fc: parseFloat(document.getElementById('cii-fc-corr')?.value) || 1,
    fj: parseFloat(document.getElementById('cii-fj')?.value) || 1
  };
  const r = calcCIICore({
    type, year,
    fc: parseFloat(document.getElementById('cii-fc').value) || 0,
    cf: parseFloat(document.getElementById('cii-cf').value) || 3.114,
    dist: parseFloat(document.getElementById('cii-dist').value) || 1,
    cap: parseFloat(document.getElementById('cii-cap').value) || 1,
    corrections
  }, SHIP_PARAMS);

  document.getElementById('cii-attained-text').textContent = fmt(r.attained, 2);
  document.getElementById('cii-req-text').textContent = fmt(r.req, 2);
  document.getElementById('cii-d1').textContent = fmt(r.d1, 2);
  document.getElementById('cii-d2').textContent = fmt(r.d2, 2);
  document.getElementById('cii-d3').textContent = fmt(r.d3, 2);
  document.getElementById('cii-d4').textContent = fmt(r.d4, 2);
  const hint = document.getElementById('cii-uncorrected-hint');
  if (hint) {
    const same = Math.abs(r.attained - r.uncorrected) < 1e-6;
    hint.textContent = same
      ? `Без корекцій AER = ${fmt(r.uncorrected, 2)} (корекції = 1.0)`
      : `Без корекцій AER = ${fmt(r.uncorrected, 2)} → з корекціями ${fmt(r.attained, 2)}`;
  }

  const colorMap = {
    A: 'bg-emerald-600 text-white', B: 'bg-emerald-400 text-white',
    C: 'bg-amber-400 text-navy-900', D: 'bg-orange-500 text-white', E: 'bg-rose-600 text-white'
  };
  const rBadge = document.getElementById('cii-rating-badge');
  rBadge.className = `w-12 h-12 rounded-xl flex items-center justify-center text-2xl font-black shadow ${colorMap[r.rating]}`;
  rBadge.textContent = r.rating;
  document.getElementById('cii-marker').style.left = `${r.markerPct}%`;
  document.getElementById('kpi-cii-val').textContent = fmt(r.attained, 2);
  document.getElementById('kpi-cii-req').textContent = fmt(r.req, 2);
  const kBadge = document.getElementById('kpi-cii-badge');
  kBadge.className = `px-3 py-0.5 rounded-full text-xs font-extrabold ${colorMap[r.rating]}`;
  kBadge.textContent = r.rating;

  const years = [2024, 2025, 2026, 2027, 2028, 2029, 2030];
  const reqSeries = years.map(y => {
    const z = SHIP_PARAMS.zFactors[String(y)] ?? 11;
    return Number((r.ref * (1 - z / 100)).toFixed(2));
  });
  const attSeries = years.map(() => Number(r.attained.toFixed(2)));
  if (ciiChartInstance) ciiChartInstance.destroy();
  ciiChartInstance = new Chart(document.getElementById('ciiChart').getContext('2d'), {
    type: 'line',
    data: {
      labels: years,
      datasets: [
        { label: 'Фактичний AER (г/DWT·миля)', data: attSeries, borderColor: '#0b192c', borderWidth: 3, tension: 0 },
        { label: 'Required CII (ціль)', data: reqSeries, borderColor: '#00a8cc', backgroundColor: 'rgba(0,168,204,0.12)', fill: true, borderDash: [6, 4], borderWidth: 2 }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
  });
}

function addFuelRow(fuelId = 'vlsfo', mass = 500) {
  const container = document.getElementById('fuel-rows-container');
  const row = document.createElement('div');
  row.className = 'fuel-row flex flex-col sm:flex-row gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200';
  const opts = EF_DATA.fueleuFuels.map(f => `<option value="${f.id}" ${f.id === fuelId ? 'selected' : ''}>${f.name} (WtW: ${f.wtw})</option>`).join('');
  row.innerHTML = `
    <select class="fuel-type flex-1 w-full border border-slate-300 rounded-lg px-2.5 py-2 text-sm bg-white">${opts}</select>
    <div class="flex items-center gap-2 w-full sm:w-auto">
      <input type="number" step="10" value="${mass}" class="fuel-mass w-full sm:w-28 border border-slate-300 rounded-lg px-2.5 py-2 text-sm" placeholder="т">
      <span class="text-xs text-slate-500 font-semibold">т</span>
      <button type="button" class="remove-fuel-btn p-2 text-rose-500 hover:bg-rose-100 rounded-lg transition">✕</button>
    </div>
  `;
  row.querySelector('.fuel-type').addEventListener('change', updateFuelEU);
  row.querySelector('.fuel-mass').addEventListener('input', updateFuelEU);
  row.querySelector('.remove-fuel-btn').addEventListener('click', () => {
    if (container.children.length > 1) { row.remove(); updateFuelEU(); }
    else showToast('Потрібен щонайменше один вид палива', 'error');
  });
  container.appendChild(row);
  updateFuelEU();
}

function updateFuelEU() {
  const rows = Array.from(document.querySelectorAll('.fuel-row')).map(el => ({
    id: el.querySelector('.fuel-type').value,
    mass: parseFloat(el.querySelector('.fuel-mass').value) || 0
  }));
  const deficitYears = parseInt(document.getElementById('fueleu-deficit-years')?.value || '0', 10);
  const r = calcFuelEUCore({
    year: document.getElementById('fueleu-year').value,
    opsMwh: parseFloat(document.getElementById('fueleu-ops').value) || 0,
    rows,
    consecutiveDeficitYears: deficitYears
  }, EF_DATA);

  document.getElementById('fueleu-actual').textContent = `${fmt(r.actual, 2)} г/МДж`;
  document.getElementById('fueleu-target').textContent = `${fmt(r.target, 2)} г/МДж`;
  document.getElementById('fueleu-energy').textContent = fmt(r.totalEnergy / 1e6, 1) + ' млн МДж';
  const cbEl = document.getElementById('fueleu-cb');
  cbEl.textContent = `${r.cbTonnes >= 0 ? '+' : ''}${fmt(r.cbTonnes, 1)}`;
  cbEl.className = r.cbTonnes >= 0 ? 'text-base font-bold text-emerald-600' : 'text-base font-bold text-rose-600';
  const penLabel = r.deficitYears > 0 && r.penalty > 0
    ? `€${fmt(r.penalty, 0)} (×${fmt(r.surchargeFactor, 1)})`
    : '€' + fmt(r.penalty, 0);
  document.getElementById('fueleu-penalty').textContent = penLabel;
  document.getElementById('fueleu-penalty-box').className = r.penalty > 0
    ? 'p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-center'
    : 'p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-center';
  document.getElementById('kpi-fueleu-val').textContent = fmt(r.actual, 2);
  const kBadge = document.getElementById('kpi-fueleu-badge');
  kBadge.className = r.penalty > 0
    ? 'px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700'
    : 'px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700';
  kBadge.textContent = r.penalty > 0 ? 'Дефіцит' : 'Профіцит';

  const yrs = Object.keys(EF_DATA.fueleuTargets);
  const lims = Object.values(EF_DATA.fueleuTargets);
  const actLine = yrs.map(() => Number(r.actual.toFixed(2)));
  if (fueleuChartInstance) fueleuChartInstance.destroy();
  fueleuChartInstance = new Chart(document.getElementById('fueleuChart').getContext('2d'), {
    type: 'line',
    data: {
      labels: yrs,
      datasets: [
        { label: 'Ліміт FuelEU (г CO₂-екв/МДж)', data: lims, borderColor: '#2ec4b6', backgroundColor: 'rgba(46,196,182,0.15)', fill: true, borderWidth: 3 },
        { label: 'Фактична інтенсивність судна', data: actLine, borderColor: '#e11d48', borderDash: [6, 4], borderWidth: 2.5 }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
  });
}

function updateMRV() {
  const r = calcMRVCore({
    fc: parseFloat(document.getElementById('mrv-fc').value) || 0,
    dist: parseFloat(document.getElementById('mrv-dist').value) || 1,
    cargo: parseFloat(document.getElementById('mrv-cargo').value) || 1,
    cf: parseFloat(document.getElementById('mrv-cf').value) || 3.114,
    voy: 1,
    phase: parseFloat(document.getElementById('ets-phase').value) || 1.0,
    price: parseFloat(document.getElementById('ets-price').value) || 70,
    scopeFactor: parseFloat(document.getElementById('ets-voyage').value) || 0.5,
    includeNonCO2: (document.getElementById('ets-nonco2')?.value ?? '1') === '1'
  });
  document.getElementById('mrv-f-d').textContent = fmt(r.fPerD, 1);
  document.getElementById('mrv-f-w').textContent = fmt(r.fPerW, 2);
  document.getElementById('mrv-c-d').textContent = fmt(r.cPerD, 1);
  document.getElementById('mrv-c-w').textContent = fmt(r.cPerW, 2);
  document.getElementById('ets-allowances').textContent = fmt(r.allowances, 0);
  document.getElementById('ets-cost').textContent = '€' + fmt(r.cost, 0);
  document.getElementById('kpi-ets-val').textContent = '€' + fmt(r.cost, 0);
  document.getElementById('kpi-ets-t').textContent = fmt(r.allowances, 0);
}

function updateSEEMP() {
  if (!SHIP_PARAMS) return;
  const type = document.getElementById('eedi-ship-type')?.value || 'bulk';
  const cap = parseFloat(document.getElementById('cii-cap')?.value || document.getElementById('eedi-capacity')?.value) || 75000;
  const baseYear = parseInt(document.getElementById('seemp-base-year')?.value || '2026', 10);
  const series = seempRequiredSeries({ type, cap, baseYear }, SHIP_PARAMS);
  const tbody = document.getElementById('seemp-series-body');
  if (tbody) {
    tbody.innerHTML = series.map(s => `<tr class="border-b border-slate-100">
      <td class="py-2 font-semibold">${s.year}</td>
      <td>${fmt(s.z, 3)}</td>
      <td class="font-bold text-navy-900">${fmt(s.required, 3)}</td>
      <td>${fmt(s.d1, 3)}</td><td>${fmt(s.d2, 3)}</td><td>${fmt(s.d3, 3)}</td><td>${fmt(s.d4, 3)}</td>
    </tr>`).join('');
  }

  const histRaw = (document.getElementById('seemp-history')?.value || '').split(/[,;\s]+/).map(x => x.trim().toUpperCase()).filter(Boolean);
  const capInfo = seempCapRequired(histRaw);
  const capBox = document.getElementById('seemp-cap-box');
  if (capBox) {
    if (capInfo.required) {
      capBox.className = 'p-3 rounded-xl text-sm font-semibold bg-rose-50 text-rose-800 border border-rose-200';
      capBox.textContent = 'CAP потрібен: ' + capInfo.reason;
    } else {
      capBox.className = 'p-3 rounded-xl text-sm font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200';
      capBox.textContent = 'CAP не потрібен (немає E або D×3).';
    }
  }

  const measuresEl = document.getElementById('seemp-measures');
  if (measuresEl && !measuresEl.dataset.ready) {
    measuresEl.innerHTML = SEEMP_MEASURES_CATALOGUE.map(m => `
      <label class="flex items-start gap-2 p-2 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
        <input type="checkbox" class="seemp-measure mt-1" data-id="${m.id}" data-min="${m.savingMin}" data-max="${m.savingMax}">
        <span><span class="font-semibold text-navy-900">${m.name}</span><br>
        <span class="text-xs text-slate-500">${m.type} · орієнтовно ${m.savingMin}–${m.savingMax}% FC</span></span>
      </label>`).join('');
    measuresEl.dataset.ready = '1';
    measuresEl.querySelectorAll('.seemp-measure').forEach(cb => cb.addEventListener('change', () => {
      const checked = [...measuresEl.querySelectorAll('.seemp-measure:checked')];
      const mid = checked.reduce((s, el) => s + (parseFloat(el.dataset.min) + parseFloat(el.dataset.max)) / 2, 0);
      const pctEl = document.getElementById('seemp-saving-pct');
      if (pctEl && checked.length) pctEl.value = Math.min(40, Math.round(mid * 10) / 10);
      updateSEEMP();
    }));
  }

  const year = parseInt(document.getElementById('cii-year')?.value || String(baseYear), 10);
  const fc = parseFloat(document.getElementById('cii-fc')?.value) || 0;
  const cf = parseFloat(document.getElementById('cii-cf')?.value) || 3.114;
  const dist = parseFloat(document.getElementById('cii-dist')?.value) || 1;
  const saving = Math.max(0, parseFloat(document.getElementById('seemp-saving-pct')?.value) || 0) / 100;
  const now = calcCIICore({ type, year, fc, cf, dist, cap }, SHIP_PARAMS);
  const after = calcCIICore({ type, year, fc: fc * (1 - saving), cf, dist, cap }, SHIP_PARAMS);
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('seemp-aer-now', fmt(now.attained, 2));
  set('seemp-aer-after', fmt(after.attained, 2));
  set('seemp-rating-now', now.rating);
  set('seemp-rating-after', after.rating);
}

function updateIWT() {
  const v = id => parseFloat(document.getElementById(id)?.value) || 0;
  const tkm = v('iwt-cargo') * v('iwt-dist');
  document.getElementById('iwt-wtw').textContent = tkm > 0 ? fmt(v('iwt-fc') * 42700 * 90.8 / tkm, 1) : '—';
  const r = calcIWTCore({
    fc: parseFloat(document.getElementById('iwt-fc').value) || 0,
    cargo: parseFloat(document.getElementById('iwt-cargo').value) || 1,
    dist: parseFloat(document.getElementById('iwt-dist').value) || 1
  });
  const stage = document.getElementById('iwt-stage').value;
  document.getElementById('iwt-eei').textContent = fmt(r.eei, 1);
  const lbl = document.getElementById('iwt-label');
  lbl.className = r.green
    ? 'px-4 py-2 rounded-xl text-center font-extrabold text-white bg-emerald-500 shadow'
    : 'px-4 py-2 rounded-xl text-center font-extrabold text-white bg-amber-500 shadow';
  lbl.innerHTML = r.green ? 'GREEN<br>CLASS' : 'STD<br>CLASS';
  const st = document.getElementById('iwt-stage-status');
  if (stage === 'stage5') {
    st.className = 'p-3 rounded-xl text-xs font-semibold bg-emerald-100 text-emerald-800';
    st.textContent = 'Відповідає вимогам Stage V (EU 2016/1628) щодо NOx та PM.';
  } else if (stage === 'ccnr2') {
    st.className = 'p-3 rounded-xl text-xs font-semibold bg-amber-100 text-amber-800';
    st.textContent = 'Перехідний рівень CCNR II. Для нових двигунів потрібен Stage V.';
  } else {
    st.className = 'p-3 rounded-xl text-xs font-semibold bg-rose-100 text-rose-800';
    st.textContent = 'Не відповідає сучасним екологічним вимогам ES-TRIN / Stage V.';
  }
}

function updateSulfur() {
  const limit = parseFloat(document.getElementById('sul-zone').value) || 0.10;
  const r = calcSulfurCore({
    fc: parseFloat(document.getElementById('sul-fc').value) || 0,
    pct: parseFloat(document.getElementById('sul-pct').value) || 0,
    limit
  });
  document.getElementById('sul-sox').textContent = fmt(r.sox, 1);
  document.getElementById('sul-result-box').className = r.ok
    ? 'p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between'
    : 'p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between';
  const v = document.getElementById('sul-verdict');
  v.className = r.ok ? 'text-xs font-semibold text-emerald-700' : 'text-xs font-semibold text-rose-700';
  v.textContent = r.ok ? `ВІДПОВІДАЄ НОРМІ (≤ ${limit.toFixed(2)}%)` : `ПЕРЕВИЩЕННЯ ЛІМІТУ (> ${limit.toFixed(2)}%)`;
}

function updateNOx() {
  const rpm = parseFloat(document.getElementById('nox-rpm').value) || 100;
  const tier = document.getElementById('nox-tier').value;
  const actual = parseFloat(document.getElementById('nox-actual').value) || 0;
  const limit = calcNOxLimit({ rpm, tier }, EF_DATA.noxLimits);
  document.getElementById('nox-limit').textContent = fmt(limit, 2);
  const ok = actual <= limit;
  const box = document.getElementById('nox-result-box');
  box.className = ok
    ? 'p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between'
    : 'p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between';
  document.getElementById('nox-verdict').textContent = ok
    ? `ВІДПОВІДАЄ ${tier.toUpperCase()} (≤ ${fmt(limit, 2)} г/кВт·год)`
    : `ПЕРЕВИЩЕННЯ ${tier.toUpperCase()} (> ${fmt(limit, 2)} г/кВт·год)`;
}

function loadPreset(key) {
  const p = PRESETS[key];
  if (!p) return;
  document.getElementById('active-ship-label').textContent = p.name;
  document.getElementById('eedi-ship-type').value = p.type;
  document.getElementById('eedi-capacity').value = p.cap;
  document.getElementById('eedi-pme').value = p.pme;
  document.getElementById('eedi-pae').value = p.pae;
  document.getElementById('eedi-vref').value = p.vref;
  document.getElementById('eedi-sfc-me').value = p.sfcMe;
  document.getElementById('eedi-sfc-ae').value = p.sfcAe;
  document.getElementById('eedi-peff').value = p.peff;
  document.getElementById('eedi-reduction').value = p.red;
  document.getElementById('eedi-fuel').value = p.fuelCf;
  document.getElementById('cii-fc').value = p.ciiFc;
  document.getElementById('cii-dist').value = p.ciiDist;
  document.getElementById('cii-cap').value = p.cap;
  document.getElementById('mrv-fc').value = p.mrvFc;
  document.getElementById('mrv-dist').value = p.mrvDist;
  document.getElementById('mrv-cargo').value = p.mrvCargo;
  document.getElementById('iwt-fc').value = p.iwtFc;
  document.getElementById('iwt-cargo').value = p.iwtCargo;
  document.getElementById('iwt-dist').value = p.iwtDist;
  document.getElementById('nox-rpm').value = p.noxRpm;

  const container = document.getElementById('fuel-rows-container');
  container.innerHTML = '';
  p.fuels.forEach(f => addFuelRow(f.id, f.mass));
  updateEEDI(); updateCII(); updateMRV(); updateIWT(); updateSulfur(); updateNOx();
  showToast(`Завантажено пресет: ${p.name}`);
}

function bindUI() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll('.nav-btn').forEach(b => {
        b.classList.remove('bg-teal-accent', 'text-white', 'shadow-md');
        b.classList.add('text-slate-300');
      });
      btn.classList.add('bg-teal-accent', 'text-white', 'shadow-md');
      btn.classList.remove('text-slate-300');
      document.querySelectorAll('.module-panel').forEach(p => p.classList.add('hidden'));
      document.getElementById(`tab-${tab}`).classList.remove('hidden');
      document.getElementById('page-title').textContent = tabTitles[tab][0];
      document.getElementById('page-subtitle').textContent = tabTitles[tab][1];
      document.getElementById('sidebar').classList.add('-translate-x-full');
      refreshActiveModule(tab);
    });
  });
  document.getElementById('mobile-menu-btn').addEventListener('click', () => document.getElementById('sidebar').classList.remove('-translate-x-full'));
  document.getElementById('close-sidebar-btn').addEventListener('click', () => document.getElementById('sidebar').classList.add('-translate-x-full'));
  document.getElementById('matrix-search').addEventListener('input', renderMatrix);
  document.getElementById('matrix-filter').addEventListener('change', renderMatrix);
  document.getElementById('preset-select').addEventListener('change', e => loadPreset(e.target.value));
  document.getElementById('add-fuel-row-btn').addEventListener('click', () => addFuelRow('b100', 200));
  document.getElementById('fueleu-year').addEventListener('change', updateFuelEU);
  document.getElementById('fueleu-ops').addEventListener('input', updateFuelEU);
  document.getElementById('fueleu-deficit-years')?.addEventListener('change', updateFuelEU);
  document.querySelectorAll('.eedi-input').forEach(el => el.addEventListener('input', () => { updateEEDI(); updateCII(); updateSEEMP(); }));
  document.querySelectorAll('.cii-input').forEach(el => el.addEventListener('input', () => { updateCII(); updateSEEMP(); }));
  document.querySelectorAll('.mrv-input').forEach(el => el.addEventListener('input', updateMRV));
  document.querySelectorAll('.iwt-input').forEach(el => el.addEventListener('input', updateIWT));
  document.querySelectorAll('.sul-input').forEach(el => el.addEventListener('input', updateSulfur));
  document.querySelectorAll('.nox-input').forEach(el => el.addEventListener('input', updateNOx));
  document.querySelectorAll('.seemp-input').forEach(el => el.addEventListener('input', updateSEEMP));
  document.querySelectorAll('.seemp-input').forEach(el => el.addEventListener('change', updateSEEMP));

  document.getElementById('export-pdf-btn').addEventListener('click', () => {
    document.getElementById('print-date').textContent = `Дата формування: ${new Date().toLocaleDateString('uk-UA')} • Судно: ${document.getElementById('active-ship-label').textContent}`;
    window.print();
  });

  document.getElementById('close-modal-btn')?.addEventListener('click', closeModal);
  document.getElementById('info-modal')?.addEventListener('click', e => { if (e.target.id === 'info-modal') closeModal(); });
  ['tool-fc', 'tool-cf', 'tool-eua', 'pool-deficit', 'pool-surplus'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', updateTools);
    document.getElementById(id)?.addEventListener('change', updateTools);
  });
  updateTools();
  document.getElementById('export-json-btn').addEventListener('click', () => {
    const type = document.getElementById('eedi-ship-type')?.value;
    const year = parseInt(document.getElementById('cii-year')?.value || '2026', 10);
    const payload = buildCompliancePackage(
      {
        vessel: {
          label: document.getElementById('active-ship-label')?.textContent,
          type,
          capacity: parseFloat(document.getElementById('cii-cap')?.value) || null,
          pme: parseFloat(document.getElementById('eedi-pme')?.value) || null
        },
        period: { year, reportingNote: 'Single-period snapshot from calculator inputs' }
      },
      {
        eedi: {
          attained: document.getElementById('res-eedi-attained')?.textContent,
          required: document.getElementById('res-eedi-req')?.textContent,
          verdict: document.getElementById('eedi-verdict-box')?.textContent
        },
        cii: {
          rating: document.getElementById('cii-rating-badge')?.textContent,
          attained: document.getElementById('cii-attained-text')?.textContent,
          required: document.getElementById('cii-req-text')?.textContent,
          corrections: {
            fi: document.getElementById('cii-fi')?.value,
            fm: document.getElementById('cii-fm')?.value,
            fc: document.getElementById('cii-fc-corr')?.value,
            fj: document.getElementById('cii-fj')?.value
          }
        },
        fueleu: {
          actual: document.getElementById('fueleu-actual')?.textContent,
          target: document.getElementById('fueleu-target')?.textContent,
          complianceBalance_t: document.getElementById('fueleu-cb')?.textContent,
          penalty: document.getElementById('fueleu-penalty')?.textContent,
          deficitYears: document.getElementById('fueleu-deficit-years')?.value
        },
        mrv: {
          allowances: document.getElementById('ets-allowances')?.textContent,
          cost: document.getElementById('ets-cost')?.textContent,
          phase: document.getElementById('ets-phase')?.value,
          scope: document.getElementById('ets-voyage')?.value
        },
        seemp: {
          history: document.getElementById('seemp-history')?.value,
          capBox: document.getElementById('seemp-cap-box')?.textContent,
          aerNow: document.getElementById('seemp-aer-now')?.textContent,
          aerAfter: document.getElementById('seemp-aer-after')?.textContent,
          ratingAfter: document.getElementById('seemp-rating-after')?.textContent
        }
      },
      `Data files version: ship-params ${SHIP_PARAMS?.version || 'n/a'}; factors ${EF_DATA?.version || 'n/a'}. Indicative only — not a substitute for RO/THETIS verification.`
    );
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ecoship-compliance-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Compliance package (JSON) завантажено');
  });
}


function refreshActiveModule(tab) {
  if (tab === 'dashboard') { renderMatrix(); updateEEDI(); updateCII(); updateFuelEU(); updateMRV(); updateTools(); }
  if (tab === 'eedi') updateEEDI();
  if (tab === 'cii') { updateCII(); if (ciiChartInstance) ciiChartInstance.resize(); }
  if (tab === 'fueleu') { updateFuelEU(); if (fueleuChartInstance) fueleuChartInstance.resize(); }
  if (tab === 'mrv') updateMRV();
  if (tab === 'iwt') updateIWT();
  if (tab === 'sulfur') updateSulfur();
  if (tab === 'nox') updateNOx();
  if (tab === 'seemp') updateSEEMP();
  if (tab === 'guide') renderMethodologies();
}


const CALC_DIAGRAMS = {
  eedi: `<svg viewBox="0 0 760 155" class="diagram-svg" role="img" aria-label="Схема розрахунку EEDI та EEXI">
    <rect x="18" y="24" width="165" height="50" rx="8" fill="#0d2b49"/><text x="100" y="45" fill="#fff" font-size="12" font-weight="700" text-anchor="middle">1. Пропульсія (P, SFC)</text><text x="100" y="63" fill="#7dd3fc" font-size="10.5" text-anchor="middle">ME 75% MCR + AE + PTI</text>
    <rect x="18" y="88" width="165" height="46" rx="8" fill="#0f4c64"/><text x="100" y="108" fill="#fff" font-size="12" font-weight="700" text-anchor="middle">2. Паливо (C_F) − Eff</text><text x="100" y="125" fill="#99f6e4" font-size="10.5" text-anchor="middle">Tank-to-Wake енергопристрої</text>
    <path d="M188 49 L245 77 L188 111" fill="none" stroke="#007791" stroke-width="2.5"/>
    <rect x="250" y="45" width="170" height="64" rx="10" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.5"/><text x="335" y="72" fill="#0c4a6e" font-size="12.5" font-weight="800" text-anchor="middle">Attained EEDI / EEXI</text><text x="335" y="94" fill="#0369a1" font-size="11" text-anchor="middle">г CO₂ / (Capacity · V_ref)</text>
    <line x1="425" y1="77" x2="475" y2="77" stroke="#0d2b49" stroke-width="2.5"/>
    <rect x="480" y="32" width="260" height="90" rx="10" fill="#ffffff" stroke="#94a3b8" stroke-width="1.5"/><text x="610" y="56" fill="#0f172a" font-size="12" font-weight="700" text-anchor="middle">Порівняння з Req = a·Cap^(−c)·(1−X%)</text><text x="610" y="80" fill="#059669" font-size="11.5" font-weight="700" text-anchor="middle">Attained ≤ Req → PASS</text><text x="610" y="103" fill="#dc2626" font-size="11.5" font-weight="700" text-anchor="middle">Attained &gt; Req → EPL / ShaPoLi</text>
  </svg>`,
  cii: `<svg viewBox="0 0 760 140" class="diagram-svg" role="img" aria-label="Схема розрахунку рейтингу CII">
    <rect x="18" y="28" width="190" height="76" rx="10" fill="#0d2b49"/><text x="113" y="55" fill="#fff" font-size="12" font-weight="700" text-anchor="middle">IMO DCS / MRV Дані</text><text x="113" y="75" fill="#bae6fd" font-size="11" text-anchor="middle">∑(FC_j · C_Fj), D_t, Cap</text><text x="113" y="93" fill="#5eead4" font-size="10.5" text-anchor="middle">AER = CO₂·10⁶ / (Cap·D_t)</text>
    <line x1="215" y1="66" x2="265" y2="66" stroke="#007791" stroke-width="2.5"/>
    <rect x="270" y="28" width="210" height="76" rx="10" fill="#f1f5f9" stroke="#0f4c64" stroke-width="1.5"/><text x="375" y="55" fill="#0f172a" font-size="12" font-weight="700" text-anchor="middle">Межі d1..d4 (MEPC.400)</text><text x="375" y="76" fill="#334155" font-size="11" text-anchor="middle">Req = Ref · (1 − Z/100)</text><text x="375" y="94" fill="#007791" font-size="10.5" text-anchor="middle">Z(2026)=11%, Z(2027)=13.625%</text>
    <line x1="485" y1="66" x2="535" y2="66" stroke="#007791" stroke-width="2.5"/>
    <rect x="540" y="28" width="202" height="76" rx="10" fill="#ecfdf5" stroke="#10b981" stroke-width="1.5"/><text x="641" y="56" fill="#065f46" font-size="12.5" font-weight="800" text-anchor="middle">Рейтинг A – E</text><text x="641" y="78" fill="#b45309" font-size="10.5" text-anchor="middle">D×3 або E×1 → SEEMP Part III</text>
  </svg>`
};

function openModal(title, bodyHtml) {
  const modal = document.getElementById('info-modal');
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHtml;
  modal.classList.remove('hidden');
}

function closeModal() {
  document.getElementById('info-modal').classList.add('hidden');
}

function renderMatrix() {
  const q = (document.getElementById('matrix-search').value || '').toLowerCase();
  const f = document.getElementById('matrix-filter').value;
  const tbody = document.getElementById('matrix-tbody');
  tbody.innerHTML = '';
  MATRIX_DATA.filter(item => {
    const matchLevel = f === 'all' || item.level === f;
    const matchQ = item.name.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q) || item.status.toLowerCase().includes(q);
    return matchLevel && matchQ;
  }).forEach(item => {
    const badgeColor = item.level === 'IMO' ? 'bg-navy-800 text-white' : item.level === 'EU' ? 'bg-sky-100 text-sky-900' : 'bg-amber-100 text-amber-900';
    const tr = document.createElement('tr');
    tr.className = 'border-b border-slate-200';
    tr.innerHTML = `
      <td class="py-3.5 px-4 font-semibold text-navy-900">${item.name}<div class="text-xs text-slate-500 font-normal mt-0.5">${item.docCode || ''}</div></td>
      <td class="py-3.5 px-4 text-slate-700">${item.desc}</td>
      <td class="py-3.5 px-4"><span class="px-2.5 py-1 rounded-md text-xs font-bold ${badgeColor}">${item.level}</span></td>
      <td class="py-3.5 px-4 text-slate-800 font-medium">${item.status}</td>
      <td class="py-3.5 px-4 whitespace-nowrap space-x-2" onclick="event.stopPropagation()">
        <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center px-2.5 py-1 rounded-lg bg-sky-50 text-sky-800 hover:bg-sky-100 text-xs font-semibold border border-sky-200">Документ ↗</a>
        <button type="button" class="open-mod-btn inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 text-navy-900 hover:bg-slate-200 text-xs font-semibold" data-tab="${item.moduleTab || 'guide'}">Калькулятор</button>
      </td>
    `;
    tr.addEventListener('click', () => {
      openModal(item.name, `
        <div class="space-y-3 text-sm text-slate-700">
          <p><strong>Код документа:</strong> ${item.docCode || '—'}</p>
          <p><strong>Рівень регулювання:</strong> ${item.level} • <strong>Статус:</strong> ${item.status}</p>
          <p><strong>Опис:</strong> ${item.desc}</p>
          <div class="pt-2 flex flex-wrap gap-3">
            <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="px-4 py-2 rounded-xl bg-navy-900 text-white font-semibold hover:bg-navy-800">Відкрити офіційне джерело ↗</a>
            <button type="button" onclick="closeModal(); document.querySelector('.nav-btn[data-tab=\'${item.moduleTab || 'guide'}\']')?.click();" class="px-4 py-2 rounded-xl bg-teal-accent text-white font-semibold">Перейти до модуля</button>
          </div>
        </div>
      `);
    });
    tr.querySelector('.open-mod-btn').addEventListener('click', () => {
      document.querySelector(`.nav-btn[data-tab="${item.moduleTab || 'guide'}"]`)?.click();
    });
    tbody.appendChild(tr);
  });
}

function updateTools() {
  const fc = parseFloat(document.getElementById('tool-fc')?.value) || 0;
  const cf = parseFloat(document.getElementById('tool-cf')?.value) || 3.114;
  const euaPrice = parseFloat(document.getElementById('tool-eua')?.value) || 70;
  const co2 = fc * cf;
  const cost = co2 * euaPrice;
  const elCo2 = document.getElementById('tool-co2-out');
  const elCost = document.getElementById('tool-cost-out');
  if (elCo2) elCo2.textContent = fmt(co2, 1) + ' т CO₂';
  if (elCost) elCost.textContent = '€' + fmt(cost, 0);

  const defCb = parseFloat(document.getElementById('pool-deficit')?.value) || 0;
  const surCb = parseFloat(document.getElementById('pool-surplus')?.value) || 0;
  const net = surCb - defCb;
  const penaltyAvoided = Math.min(defCb, surCb) * 2.4; // орієнтовна економія € тис.
  const elNet = document.getElementById('pool-net-out');
  const elSav = document.getElementById('pool-savings-out');
  if (elNet) {
    elNet.textContent = `${net >= 0 ? '+' : ''}${fmt(net, 1)} т CO₂-екв`;
    elNet.className = net >= 0 ? 'text-xl font-extrabold text-emerald-700' : 'text-xl font-extrabold text-rose-700';
  }
  if (elSav) elSav.textContent = '≈ €' + fmt(penaltyAvoided / 2.4 * 640, 0);
}


function renderMethodologies() {
  const map = {
    eedi: 'eedi-methodology-box',
    cii: 'cii-methodology-box',
    fueleu: 'fueleu-methodology-box',
    mrv_ets: 'mrv-methodology-box',
    iwt: 'iwt-methodology-box',
    sulfur: 'sulfur-methodology-box',
    nox: 'nox-methodology-box',
    gnf: 'gnf-methodology-box'
  };
  const guideAll = document.getElementById('guide-all-methodologies');
  if (guideAll) guideAll.innerHTML = '';

  METHODOLOGIES_DATA.forEach(m => {
    const stepsHtml = (m.steps || []).map((s, i) => `<li><span class="font-semibold text-navy-900">${i + 1}.</span> ${s}</li>`).join('');
    const pitfallsHtml = (m.pitfalls || []).map(p => `<li>${p}</li>`).join('');
    let tableHtml = '';
    if (m.tables && m.tables.headers && m.tables.rows) {
      const ths = m.tables.headers.map(h => `<th class="py-2 px-3 text-left font-semibold text-navy-900 border-b border-slate-200">${h}</th>`).join('');
      const trs = m.tables.rows.map(r => `<tr class="border-b border-slate-100">${r.map(c => `<td class="py-2 px-3 text-slate-700">${c}</td>`).join('')}</tr>`).join('');
      tableHtml = `<div class="overflow-x-auto mt-2"><table class="w-full text-xs border border-slate-200 rounded-xl overflow-hidden"><thead class="bg-slate-100"><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`;
    }
    const linksHtml = (m.links || []).map(l => `<a href="${l.url}" target="_blank" rel="noopener noreferrer" class="text-teal-accent hover:underline font-medium">${l.label} ↗</a>`).join(' • ');

    const diagHtml = CALC_DIAGRAMS[m.id] ? `<div class="mt-2">${CALC_DIAGRAMS[m.id]}</div>` : '';
    const cardHtml = `
      <details class="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <summary class="cursor-pointer px-5 py-3.5 bg-slate-50 hover:bg-slate-100 font-bold text-sm text-navy-900 flex items-center justify-between">
          <span>Методика розрахунку: ${m.title}</span>
          <span class="text-xs font-medium text-teal-accent">Згорнути / Розгорнути</span>
        </summary>
        <div class="p-5 space-y-4 text-xs text-slate-700 leading-relaxed">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div class="p-3 bg-slate-50 rounded-xl"><span class="font-semibold text-navy-900">Сфера застосування:</span> ${m.scope}</div>
            <div class="p-3 bg-slate-50 rounded-xl"><span class="font-semibold text-navy-900">Одиниці вимірювання:</span> ${m.units}</div>
          </div>
          ${m.formulaHtml ? `<div class="math-box p-3.5 rounded-xl overflow-x-auto">${m.formulaHtml}</div>` : ''}
          <div>
            <p class="font-semibold text-navy-900 mb-1.5">Покроковий алгоритм:</p>
            <ol class="space-y-1 pl-1">${stepsHtml}</ol>
          </div>
          ${pitfallsHtml ? `<div class="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80"><p class="font-semibold text-amber-950 mb-1">Незрозумілі місця та обмеження методичних рекомендацій:</p><ul class="list-disc pl-5 space-y-1 text-amber-900">${pitfallsHtml}</ul></div>` : ''}
          ${m.workedExample ? `<div class="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200/80"><p class="font-semibold text-navy-900 mb-1">Числовий приклад:</p><p class="text-slate-700">${m.workedExample}</p></div>` : ''}
          ${diagHtml}
          ${tableHtml}
          <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            <span><strong>Джерела:</strong> ${(m.references || []).join(' • ')}</span>
            <span>${linksHtml}</span>
          </div>
        </div>
      </details>
    `;
    const el = document.getElementById(map[m.id]);
    if (el) el.innerHTML = cardHtml;
    if (guideAll) guideAll.insertAdjacentHTML('beforeend', cardHtml);
  });
}

async function init() {
  const [regsRes, spRes, efRes, methRes] = await Promise.all([
    fetch('./data/regulations.json'),
    fetch('./data/ship-parameters.json'),
    fetch('./data/emission-factors.json'),
    fetch('./data/methodologies.json')
  ]);
  MATRIX_DATA = await regsRes.json();
  SHIP_PARAMS = await spRes.json();
  EF_DATA = await efRes.json();
  const methJson = await methRes.json();
  METHODOLOGIES_DATA = methJson.modules || [];
  renderMethodologies();
  const eco = await (await fetch('./data/eco.json', { cache: 'no-store' })).json();
  Object.assign(tabTitles, initEco({ ...eco, shipParams: SHIP_PARAMS, fuels: EF_DATA.fueleuFuels, target: y => EF_DATA.fueleuTargets[y] ?? 89.34, ports: (await (await fetch('./data/port-rates.json', { cache: 'no-store' })).json()).ports }));
  bindUI();
  initUI(SHIP_PARAMS);
  initGlossary();
  initRegistry(showToast);
  renderMatrix();
  loadPreset('panamax');
  if (window.anime) {
    window.anime({ targets: '.kpi-card', translateY: [10, 0], opacity: [0, 1], delay: window.anime.stagger(60), duration: 400, easing: 'easeOutQuad' });
  }
}

init().catch(e => { console.error(e); showToast('Не вдалося завантажити дані. Запустіть застосунок через start.bat або start.sh', 'error'); });
