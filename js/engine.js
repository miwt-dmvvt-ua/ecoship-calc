// EcoShip Calc Pro — Математичне ядро (ES Module)

export function calcEEDICore({ type, cap, pme, pae, vref, cf, sfcMe, sfcAe, peff, red }, paramsMap) {
  const numerator = (pme * cf * sfcMe) + (pae * cf * sfcAe) - (peff * cf * sfcMe);
  const effCap = type === 'container' ? 0.7 * cap : cap; // EEDI контейнеровозів: 70% DWT
  const attained = Math.max(0, numerator / (Math.max(1, effCap) * Math.max(0.1, vref)));
  const p = paramsMap[type] || paramsMap.bulk;
  const refLine = p.a * Math.pow(Math.max(1, cap), -p.c);
  const req = refLine * (1 - red / 100);
  const pass = attained <= req;
  let cutKw = 0, cutPct = 0, reqPme = pme;
  if (!pass) {
    const allowedNum = req * effCap * vref;
    reqPme = Math.max(0, (allowedNum - (pae * cf * sfcAe) + (peff * cf * sfcMe)) / (cf * sfcMe || 1));
    cutKw = Math.max(0, pme - reqPme);
    cutPct = pme > 0 ? (cutKw / pme) * 100 : 0;
  }
  return { attained, refLine, req, pass, cutKw, cutPct, reqPme };
}

export function calcCIICore({ type, year, fc, cf, dist, cap }, shipParams) {
  const z = shipParams.zFactors[String(year)] ?? 11;
  const attained = (fc * cf * 1e6) / (Math.max(1, cap) * Math.max(1, dist));
  const p = shipParams.eediCiiParams[type] || shipParams.eediCiiParams.bulk;
  // MEPC.353(78) (G2) та MEPC.354(78) (G4)
  let { a, c } = p.cii, refCap = Math.max(1, cap), d = [p.d1, p.d2, p.d3, p.d4];
  if (type === 'bulk') refCap = Math.min(refCap, 279000);
  if (type === 'general' && cap < 20000) { a = 588; c = 0.3885; }
  if (type === 'gas' && cap >= 65000) { a = 14405e7; c = 2.071; d = [0.81, 0.91, 1.12, 1.44]; }
  if (type === 'lng' && cap < 100000) {
    a = cap >= 65000 ? 14479e10 : 14779e10; c = 2.673; d = [0.78, 0.92, 1.10, 1.37];
    refCap = Math.max(refCap, 65000);
  }
  const ref = a * Math.pow(refCap, -c);
  const req = ref * (1 - z / 100);
  const [d1, d2, d3, d4] = d.map(k => req * k);
  let rating = 'C', markerPct = 50;
  if (attained <= d1) { rating = 'A'; markerPct = 10; }
  else if (attained <= d2) { rating = 'B'; markerPct = 30; }
  else if (attained <= d3) { rating = 'C'; markerPct = 50; }
  else if (attained <= d4) { rating = 'D'; markerPct = 70; }
  else { rating = 'E'; markerPct = 90; }
  return { attained, req, ref, d1, d2, d3, d4, rating, markerPct };
}

export function calcFuelEUCore({ year, opsMwh, rows }, efData) {
  const target = efData.fueleuTargets[String(year)] ?? 89.34;
  let totalEnergy = opsMwh * 3600;
  let totalGhg = 0;
  rows.forEach(r => {
    const f = efData.fueleuFuels.find(x => x.id === r.id);
    if (f) {
      const e = r.mass * f.lcv;
      totalEnergy += e;
      totalGhg += e * f.wtw;
    }
  });
  const actual = totalEnergy > 0 ? totalGhg / totalEnergy : 0;
  const cbGrams = (target - actual) * totalEnergy;
  const cbTonnes = cbGrams / 1e6;
  const penalty = cbGrams < 0 && actual > 0 ? (Math.abs(cbGrams) / (actual * 41000)) * 2400 : 0;
  return { actual, target, totalEnergy, cbTonnes, penalty };
}

export function calcMRVCore({ fc, dist, cargo, cf, voy, phase, price }) {
  const co2 = fc * cf;
  const fPerD = (fc * 1000) / Math.max(1, dist);
  const fPerW = (fc * 1e6) / (Math.max(1, cargo) * Math.max(1, dist));
  const cPerD = (co2 * 1000) / Math.max(1, dist);
  const cPerW = (co2 * 1e6) / (Math.max(1, cargo) * Math.max(1, dist));
  // ETS з 2026 р.: CO₂, CH₄, N₂O (GWP 28 і 265); для LNG — Otto середньообертовий
  const co2eq = fc * (cf === 2.75 ? 0.969 * (2.75 + 0.00011 * 265) + 0.031 * 28 : cf + 0.00005 * 28 + 0.00018 * 265);
  const allowances = co2eq * voy * phase;
  const cost = allowances * price;
  return { co2, fPerD, fPerW, cPerD, cPerW, allowances, cost };
}

export function calcIWTCore({ fc, cargo, dist }) {
  const eei = (fc * 3.206 * 1e6) / (Math.max(1, cargo) * Math.max(1, dist));
  return { eei, green: eei <= 25 };
}

export function calcSulfurCore({ fc, pct, limit }) {
  const sox = fc * 20 * pct;
  return { sox, ok: pct <= limit };
}

export function calcNOxLimit({ rpm, tier }, noxLimits) {
  const n = Math.max(1, rpm);
  const t = noxLimits[tier] || noxLimits.tier3;
  if (n < 130) return t.low;
  if (n >= 2000) return t.high;
  return t.mid.a * Math.pow(n, t.mid.exp);
}
