import { calcCII, calcFuelEU, calcMRVAndETS } from './engine.js';

let efData, ciiParams, regs;
let ciiChart;

async function init() {
  const [efRes, ciiRes, regRes] = await Promise.all([
    fetch('./data/emission-factors.json'),
    fetch('./data/cii-parameters.json'),
    fetch('./data/regulations.json')
  ]);
  efData = await efRes.json();
  ciiParams = await ciiRes.json();
  regs = await regRes.json();

  populateSelects();
  renderRegulations();
  bindEvents();
  recalculate();
}

function populateSelects() {
  const fuelSel = document.getElementById('fuelType');
  fuelSel.innerHTML = Object.entries(efData.fuels)
    .map(([k, v]) => `<option value="${k}">${v.name} (C_F=${v.cf})</option>`)
    .join('');
  fuelSel.value = 'VLSFO';

  const typeSel = document.getElementById('shipType');
  typeSel.innerHTML = Object.entries(ciiParams.shipTypes)
    .map(([k, v]) => `<option value="${k}">${v.name}</option>`)
    .join('');
}

function renderRegulations(filter = 'ALL') {
  const tbody = document.getElementById('regBody');
  const rows = regs.filter(r => filter === 'ALL' || r.scope === filter);
  tbody.innerHTML = rows.map(r => `
    <tr>
      <td><strong>${r.title}</strong></td>
      <td><span class="badge" style="color:#0b192c;border-color:#00a8cc;">${r.scope}</span></td>
      <td>${r.metric}</td>
      <td>${r.status}</td>
    </tr>
  `).join('');
}

function recalculate() {
  const shipType = document.getElementById('shipType').value;
  const fuelKey = document.getElementById('fuelType').value;
  const dwt = Math.max(1, Number(document.getElementById('dwt').value));
  const distanceNm = Math.max(1, Number(document.getElementById('distance').value));
  const fuelTons = Math.max(0, Number(document.getElementById('fuelTons').value));
  const year = Number(document.getElementById('year').value);
  const euaPrice = Number(document.getElementById('euaPrice').value);
  const fuel = efData.fuels[fuelKey];

  const cii = calcCII({ shipType, dwt, distanceNm, fuelTons, cf: fuel.cf, year }, ciiParams);
  const fueleu = calcFuelEU({ fuelTons, fuelKey, year }, efData);
  const mrv = calcMRVAndETS({ fuelTons, cf: fuel.cf, dwt, distanceNm, euaPrice, year }, efData);

  document.getElementById('kpiCii').textContent = `${cii.attained.toFixed(2)} (${cii.rating})`;
  document.getElementById('kpiCiiSub').textContent = `Вимога: ${cii.ciiReq.toFixed(2)} г CO₂/т·м.милю`;
  document.getElementById('kpiCo2').textContent = `${mrv.co2Tons.toFixed(1)} т`;
  document.getElementById('kpiEts').textContent = `€${mrv.etsCostEur.toLocaleString('uk-UA', { maximumFractionDigits: 0 })}`;
  document.getElementById('kpiFuelEu').textContent = `${fueleu.actualIntensity.toFixed(1)} г/МДж`;
  document.getElementById('kpiFuelEuSub').textContent = `Ціль: ${fueleu.targetIntensity.toFixed(1)} г/МДж | Штраф: €${fueleu.penaltyEur.toLocaleString('uk-UA', { maximumFractionDigits: 0 })}`;

  document.getElementById('mrvOut').innerHTML = `
    <li>Витрата палива на відстань: <strong>${mrv.fuelPerNm.toFixed(2)} кг/м.милю</strong></li>
    <li>Викиди CO₂ на відстань: <strong>${mrv.co2PerNm.toFixed(2)} кг CO₂/м.милю</strong></li>
    <li>Витрата палива на транспортну роботу: <strong>${mrv.fuelPerTnm.toFixed(2)} г/т·м.милю</strong></li>
    <li>Викиди CO₂ на транспортну роботу: <strong>${mrv.co2PerTnm.toFixed(2)} г CO₂/т·м.милю</strong></li>
  `;

  updateChart(cii, shipType, dwt, distanceNm, fuelTons, fuel.cf);
  if (window.anime) {
    window.anime({ targets: '.kpi', scale: [0.95, 1], duration: 300, easing: 'easeOutQuad' });
  }
}

function updateChart(cii, shipType, dwt, distanceNm, fuelTons, cf) {
  const ctx = document.getElementById('ciiChart').getContext('2d');
  const years = [2023, 2024, 2025, 2026, 2027, 2028];
  const reqs = years.map(y => calcCII({ shipType, dwt, distanceNm, fuelTons, cf, year: y }, ciiParams).ciiReq.toFixed(2));
  const attained = years.map(() => cii.attained.toFixed(2));

  if (ciiChart) ciiChart.destroy();
  ciiChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: years,
      datasets: [
        { label: 'Фактичний CII', data: attained, borderColor: '#00a8cc', tension: 0.2, borderWidth: 3 },
        { label: 'Вимога CII (Required)', data: reqs, borderColor: '#ef4444', borderDash: [6, 4], tension: 0.2, borderWidth: 2 }
      ]
    },
    options: { responsive: true, plugins: { legend: { position: 'bottom' } } }
  });
}

function bindEvents() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn, .panel').forEach(el => el.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    });
  });
  ['shipType','fuelType','dwt','distance','fuelTons','year','euaPrice'].forEach(id => {
    document.getElementById(id).addEventListener('input', recalculate);
  });
  document.getElementById('regFilter').addEventListener('change', e => renderRegulations(e.target.value));
}

init();
