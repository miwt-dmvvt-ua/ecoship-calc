import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('кожен блок методики лежить усередині своєї вкладки', () => {
  for (const [id, tab] of ['eedi', 'cii', 'fueleu', 'mrv', 'iwt', 'sulfur', 'nox'].map(t => [`${t}-methodology-box`, `tab-${t}`])) {
    const start = html.indexOf(`<section id="${tab}"`), end = html.indexOf('</section>', start);
    const at = html.indexOf(`id="${id}"`);
    assert.ok(at > start && at < end, `${id} поза ${tab}`);
  }
  assert.equal(html.match(/<section\b/g).length, html.match(/<\/section>/g).length);
});
