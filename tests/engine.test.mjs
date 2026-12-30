import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../js/engine.js';
const json = f => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url)));
const ships = json('ship-parameters.json'), ef = json('emission-factors.json');
const near = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);
const cii = (type, cap) => E.calcCIICore({ type, year: 2026, fc: 1000, cf: 3.114, dist: 10000, cap }, ships);

test('CII: базові лінії MEPC.353(78)', () => {
  near(cii('bulk', 75000).req, 4745 * 75000 ** -0.622 * 0.89);
  near(cii('lng', 120000).ref, 9.827);
  near(cii('lng', 92000).ref, 14479e10 * 92000 ** -2.673);
});
test('EEDI контейнеровоза рахується на 70% DWT', () => {
  const x = { cap: 50000, pme: 30000, pae: 2000, vref: 21, cf: 3.114, sfcMe: 165, sfcAe: 200, peff: 0, red: 0 };
  const p = ships.eediCiiParams;
  near(E.calcEEDICore({ ...x, type: 'container' }, p).attained * 0.7, E.calcEEDICore({ ...x, type: 'bulk' }, p).attained);
});
test('FuelEU: WtW і штраф', () => {
  near(ef.fueleuFuels.find(f => f.id === 'lng').wtw, 89.2, 0.1);
  const r = E.calcFuelEUCore({ year: 2025, opsMwh: 0, rows: [{ id: 'vlsfo', mass: 1000 }] }, ef);
  near(r.penalty, Math.abs(r.cbTonnes) * 1e6 / (r.actual * 41000) * 2400, 1);
});
test('NOx Tier III при 105 об/хв', () => near(E.calcNOxLimit({ rpm: 105, tier: 'tier3' }, ef.noxLimits), 3.4));
