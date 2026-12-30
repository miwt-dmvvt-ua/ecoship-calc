/**
 * EcoShip Calc Pro — Mathematical core (ES Module)
 * Sources: MARPOL Annex VI (MEPC.353/354/355/400), FuelEU 2023/1805, EU ETS Directive 2003/87/EC
 * Version: 4.0.0 — superintendent-grade (corrections, SEEMP III, FuelEU escalators, ETS 2026)
 */

/** EEDI / EEXI attained and required; EPL / ShaPoLi suggestion if FAIL */
export function calcEEDICore({ type, cap, pme, pae, vref, cf, sfcMe, sfcAe, peff, red }, paramsMap) {
  const numerator = (pme * cf * sfcMe) + (pae * cf * sfcAe) - (peff * cf * sfcMe);
  const effCap = type === 'container' ? 0.7 * cap : cap;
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
  return { attained, refLine, req, pass, cutKw, cutPct, reqPme, marginPct: req > 0 ? ((req - attained) / req) * 100 : 0 };
}

/**
 * CII with optional correction factors (MEPC.355(78) interim guidelines).
 * corrections: { fi, fm, fc, fj } — multipliers applied to denominator or numerator as per G5.
 * Simplified professional model:
 *   attained = (FC × CF × 10^6 × fj) / (Capacity × Distance × fi × fm × fc)
 * where fi (ice), fm (structural), fc (chemical tanker / others), fj (voyage adjustments factor on fuel).
 * Default all = 1 (no correction).
 */
export function calcCIICore({ type, year, fc, cf, dist, cap, corrections }, shipParams) {
  const z = shipParams.zFactors[String(year)] ?? 11;
  const c = corrections || {};
  const fi = Number(c.fi) > 0 ? Number(c.fi) : 1;
  const fm = Number(c.fm) > 0 ? Number(c.fm) : 1;
  const fcCorr = Number(c.fc) > 0 ? Number(c.fc) : 1;
  const fj = Number(c.fj) > 0 ? Number(c.fj) : 1;

  const attained = (fc * cf * 1e6 * fj) / (Math.max(1, cap) * Math.max(1, dist) * fi * fm * fcCorr);
  const p = shipParams.eediCiiParams[type] || shipParams.eediCiiParams.bulk;
  let { a, c: exp } = p.cii;
  let refCap = Math.max(1, cap);
  let d = [p.d1, p.d2, p.d3, p.d4];

  if (type === 'bulk') refCap = Math.min(refCap, 279000);
  if (type === 'general' && cap < 20000) { a = 588; exp = 0.3885; }
  if (type === 'gas' && cap >= 65000) { a = 14405e7; exp = 2.071; d = [0.81, 0.91, 1.12, 1.44]; }
  if (type === 'lng' && cap < 100000) {
    a = cap >= 65000 ? 14479e10 : 14779e10;
    exp = 2.673;
    d = [0.78, 0.92, 1.10, 1.37];
    refCap = Math.max(refCap, 65000);
  }

  const ref = a * Math.pow(refCap, -exp);
  const req = ref * (1 - z / 100);
  const [d1, d2, d3, d4] = d.map(k => req * k);
  let rating = 'C', markerPct = 50;
  if (attained <= d1) { rating = 'A'; markerPct = 10; }
  else if (attained <= d2) { rating = 'B'; markerPct = 30; }
  else if (attained <= d3) { rating = 'C'; markerPct = 50; }
  else if (attained <= d4) { rating = 'D'; markerPct = 70; }
  else { rating = 'E'; markerPct = 90; }

  return {
    attained, req, ref, d1, d2, d3, d4, rating, markerPct, z,
    correctionsApplied: { fi, fm, fc: fcCorr, fj },
    uncorrected: (fc * cf * 1e6) / (Math.max(1, cap) * Math.max(1, dist))
  };
}

/** Required CII for a year (for SEEMP Part III three-year table) */
export function requiredCIIForYear({ type, year, cap }, shipParams) {
  const r = calcCIICore({ type, year, fc: 0, cf: 3.114, dist: 1, cap, corrections: null }, shipParams);
  return { year, required: r.req, ref: r.ref, z: r.z, d1: r.d1, d2: r.d2, d3: r.d3, d4: r.d4 };
}

/** Three-year required CII sequence starting from baseYear (default 2026) */
export function seempRequiredSeries({ type, cap, baseYear = 2026 }, shipParams) {
  return [0, 1, 2].map(i => requiredCIIForYear({ type, year: baseYear + i, cap }, shipParams));
}

/**
 * FuelEU Maritime (Reg. 2023/1805)
 * Compliance balance CB = (GHGIE_target − GHGIE_actual) × Energy_total  [gCO2e]
 * Penalty ≈ |CB| / (GHGIE_actual × 41000) × 2400 EUR  (VLSFO-eq reference)
 * consecutiveDeficitYears: 0 = first deficit year; each further year +10% surcharge on penalty
 */
export function calcFuelEUCore({ year, opsMwh, rows, consecutiveDeficitYears = 0 }, efData) {
  const y = String(year);
  let target = efData.fueleuTargets[y];
  if (target == null) {
    // interpolate / clamp for intermediate years (2026–2029 etc.)
    const keys = Object.keys(efData.fueleuTargets).map(Number).sort((a, b) => a - b);
    const base = efData.fueleuBaseline ?? 91.16;
    if (Number(year) < keys[0]) target = base * (1 - 0.02); // 2025-style
    else {
      let lo = keys[0], hi = keys[keys.length - 1];
      for (let i = 0; i < keys.length - 1; i++) {
        if (Number(year) >= keys[i] && Number(year) <= keys[i + 1]) { lo = keys[i]; hi = keys[i + 1]; break; }
      }
      const t0 = efData.fueleuTargets[String(lo)];
      const t1 = efData.fueleuTargets[String(hi)];
      const f = hi === lo ? 0 : (Number(year) - lo) / (hi - lo);
      target = t0 + (t1 - t0) * f;
    }
  }

  let totalEnergy = (opsMwh || 0) * 3600; // MWh → MJ
  let totalGhg = 0;
  const breakdown = [];
  (rows || []).forEach(r => {
    const f = efData.fueleuFuels.find(x => x.id === r.id);
    if (!f || !(r.mass > 0)) return;
    const e = r.mass * f.lcv;
    const ghg = e * f.wtw;
    totalEnergy += e;
    totalGhg += ghg;
    breakdown.push({ id: r.id, name: f.name, mass: r.mass, energyMJ: e, wtw: f.wtw, ghg });
  });

  const actual = totalEnergy > 0 ? totalGhg / totalEnergy : 0;
  const cbGrams = (target - actual) * totalEnergy;
  const cbTonnes = cbGrams / 1e6;
  const deficitYears = Math.max(0, consecutiveDeficitYears | 0);
  let penalty = 0;
  if (cbGrams < 0 && actual > 0) {
    const basePenalty = (Math.abs(cbGrams) / (actual * 41000)) * 2400;
    const surcharge = 1 + 0.1 * deficitYears; // +10% per consecutive deficit year
    penalty = basePenalty * surcharge;
  }
  return {
    actual, target, totalEnergy, totalGhg, cbGrams, cbTonnes, penalty,
    deficitYears, surchargeFactor: 1 + 0.1 * deficitYears,
    compliant: cbTonnes >= 0, breakdown
  };
}

/**
 * EU MRV indicators + EU ETS liability
 * phase: 0.4 (2024), 0.7 (2025), 1.0 (2026+)
 * scopeFactor: 1.0 intra-EU, 0.5 extra-EU (to/from), 0 for outside scope
 * CH4 / N2O included from 2026 (simplified emission factors)
 */
export function calcMRVCore({ fc, dist, cargo, cf, voy, phase, price, scopeFactor = 1, includeNonCO2 = true }) {
  const co2 = fc * cf;
  const fPerD = (fc * 1000) / Math.max(1, dist);
  const fPerW = (fc * 1e6) / (Math.max(1, cargo) * Math.max(1, dist));
  const cPerD = (co2 * 1000) / Math.max(1, dist);
  const cPerW = (co2 * 1e6) / (Math.max(1, cargo) * Math.max(1, dist));

  // Tank-to-wake CO2eq: CO2 + CH4·GWP28 + N2O·GWP265 (indicative defaults)
  let co2eq;
  if (!includeNonCO2) {
    co2eq = co2;
  } else if (Math.abs(cf - 2.75) < 0.02) {
    // LNG Otto medium-speed indicative slip mix
    co2eq = fc * (0.969 * (2.75 + 0.00011 * 265) + 0.031 * 28);
  } else {
    co2eq = fc * (cf + 0.00005 * 28 + 0.00018 * 265);
  }

  const sf = Math.max(0, Math.min(1, scopeFactor));
  const ph = Math.max(0, Math.min(1, phase));
  const allowances = co2eq * Math.max(0, voy) * ph * sf;
  const cost = allowances * Math.max(0, price);
  return { co2, co2eq, fPerD, fPerW, cPerD, cPerW, allowances, cost, phase: ph, scopeFactor: sf };
}

/**
 * Indicative IWT carbon intensity screening (g CO2 / t-km).
 * NOTE: Does NOT verify technical compliance with CESNI ES-TRIN 2025/1 / 2027/1, ES-RIS 2027/1 or ES-QIN.
 */
export function calcIWTCore({ fc, cargo, dist }) {
  const eei = (fc * 3.206 * 1e6) / (Math.max(1, cargo) * Math.max(1, dist));
  return { eei, green: eei <= 25, scope: 'indicative-carbon-intensity-only', cesniComplianceVerified: false };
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

/**
 * SEEMP Part III helpers
 * CAP required if rating E once, or D for three consecutive years (caller tracks history).
 */
export function seempCapRequired(ratingHistory) {
  // ratingHistory: array of recent ratings, newest last, e.g. ['C','D','D']
  if (!ratingHistory || !ratingHistory.length) return { required: false, reason: '' };
  const last = ratingHistory[ratingHistory.length - 1];
  if (last === 'E') return { required: true, reason: 'Рейтинг E за останній звітний рік — потрібен Corrective Action Plan (CAP).' };
  if (ratingHistory.length >= 3) {
    const last3 = ratingHistory.slice(-3);
    if (last3.every(r => r === 'D')) {
      return { required: true, reason: 'Рейтинг D три роки поспіль — потрібен Corrective Action Plan (CAP).' };
    }
  }
  return { required: false, reason: '' };
}

/** Suggest operational measures catalogue (indicative % ranges for screening) */
export const SEEMP_MEASURES_CATALOGUE = [
  { id: 'speed', name: 'Оптимізація швидкості / slow steaming', savingMin: 5, savingMax: 15, type: 'operational' },
  { id: 'trim', name: 'Trim optimization', savingMin: 1, savingMax: 4, type: 'operational' },
  { id: 'weather', name: 'Weather routing', savingMin: 2, savingMax: 5, type: 'operational' },
  { id: 'hull', name: 'Hull & propeller cleaning / coating', savingMin: 3, savingMax: 10, type: 'technical' },
  { id: 'epl', name: 'Engine Power Limitation (EPL / ShaPoLi)', savingMin: 5, savingMax: 20, type: 'technical' },
  { id: 'ops', name: 'Onshore Power Supply (OPS) in port', savingMin: 1, savingMax: 3, type: 'operational' },
  { id: 'fuel', name: 'Biofuel / low-GHG fuel blend', savingMin: 5, savingMax: 30, type: 'fuel' },
  { id: 'aux', name: 'Auxiliary engine / hotel load reduction', savingMin: 1, savingMax: 5, type: 'operational' }
];

/**
 * Unified period snapshot: one set of operational data → CII + MRV/ETS + FuelEU
 */
export function calcPeriodCompliance(input, shipParams, efData) {
  const {
    type, cap, year,
    fc, cf, dist, cargo,
    corrections,
    fuels, opsMwh, consecutiveDeficitYears,
    voyShare, euaPrice, etsPhase, scopeFactor, includeNonCO2
  } = input;

  const cii = calcCIICore({ type, year, fc, cf, dist, cap, corrections }, shipParams);
  const mrv = calcMRVCore({
    fc, dist, cargo: cargo ?? cap, cf,
    voy: voyShare ?? 1,
    phase: etsPhase ?? (year >= 2026 ? 1 : year >= 2025 ? 0.7 : 0.4),
    price: euaPrice ?? 70,
    scopeFactor: scopeFactor ?? 1,
    includeNonCO2: includeNonCO2 !== false
  });
  const fueleu = calcFuelEUCore({
    year, opsMwh: opsMwh || 0,
    rows: fuels || [],
    consecutiveDeficitYears: consecutiveDeficitYears || 0
  }, efData);

  const series = seempRequiredSeries({ type, cap, baseYear: year }, shipParams);
  return { cii, mrv, fueleu, seempSeries: series, year, type, cap };
}

/** Build exportable compliance package for verifier / office */
export function buildCompliancePackage(meta, results, methodologiesNote) {
  return {
    meta: {
      generatedAt: new Date().toISOString(),
      tool: 'EcoShip Calc Pro',
      version: '4.0.0',
      vessel: meta.vessel || {},
      period: meta.period || {},
      disclaimer: 'Indicative engineering calculation. Not a substitute for class/RO verification or THETIS submission.'
    },
    eedi: results.eedi || null,
    cii: results.cii || null,
    fueleu: results.fueleu || null,
    mrvEts: results.mrv || null,
    seemp: results.seemp || null,
    methodologiesNote: methodologiesNote || 'See docs/METHODOLOGIES.md and data/*.json version fields.'
  };
}
