// Групи меню, посилання на вкладки, темна тема, прогноз CII, офлайн-режим
import { calcCIICore } from './engine.js';
const $ = id => document.getElementById(id);
const GROUPS = { 'Огляд': ['dashboard','registry','guide'], 'Енергоефективність': ['eedi','cii','iwt','decision'], 'Паливо та викиди': ['fueleu','sulfur','nox','pollutants','zones'], 'Витрати й ризики': ['mrv','liability','ports'], 'Україна': ['ua'] };

export function initUI(shipParams) {
  const nav = document.querySelector('#sidebar nav');
  const btn = t => nav.querySelector(`.nav-btn[data-tab="${t}"]`);
  nav.insertAdjacentHTML('afterbegin', `<div class="nav-groups">${Object.keys(GROUPS).map(g => `<button type="button" data-group="${g}">${g}</button>`).join('')}</div>`);
  const show = g => {
    nav.querySelectorAll('.nav-btn').forEach(b => { b.hidden = !GROUPS[g].includes(b.dataset.tab); });
    nav.querySelectorAll('[data-group]').forEach(b => b.setAttribute('aria-pressed', b.dataset.group === g));
  };
  const groupOf = t => Object.keys(GROUPS).find(g => GROUPS[g].includes(t));
  nav.addEventListener('click', e => {
    const { group, tab } = e.target.closest('button')?.dataset || {};
    if (group) { show(group); btn(GROUPS[group][0]).click(); }
    if (tab) { show(groupOf(tab)); history.replaceState(null, '', `#${tab}`); }
  });
  const open = () => { const t = location.hash.slice(1); if (groupOf(t)) btn(t).click(); };
  addEventListener('hashchange', open);
  show('Огляд'); open();

  // Тема: за налаштуванням системи, вибір запам’ятовується
  const theme = dark => { document.documentElement.classList.toggle('dark', dark); $('theme-btn').textContent = dark ? 'Світла тема' : 'Темна тема'; };
  $('export-json-btn').insertAdjacentHTML('afterend', '<button type="button" id="theme-btn" class="px-3 py-2 rounded-lg text-sm font-semibold text-white border border-slate-500"></button>');
  let saved; try { saved = localStorage.getItem('ecoship-theme'); } catch { /* сховище недоступне */ }
  theme(saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  $('theme-btn').onclick = () => {
    const dark = !document.documentElement.classList.contains('dark');
    theme(dark); try { localStorage.setItem('ecoship-theme', dark ? 'dark' : 'light'); } catch { /* сховище недоступне */ }
  };

  $('tab-cii').insertAdjacentHTML('beforeend', '<div class="ui-card p-5 space-y-2"><h3 class="font-bold text-lg">Прогноз до 2030 року за незмінної експлуатації</h3><div class="overflow-x-auto"><table class="ui-table w-full text-left"><thead><tr><th>Рік</th><th>Вимога</th><th>Рейтинг</th><th>Скорочення палива, щоб утримати C</th></tr></thead><tbody id="cii-forecast"></tbody></table></div></div>');
  const forecast = () => {
    const v = id => parseFloat($(id).value) || 0;
    const arg = { type: $('eedi-ship-type').value, fc: v('cii-fc'), cf: v('cii-cf') || 3.114, dist: v('cii-dist') || 1, cap: v('cii-cap') || 1 };
    $('cii-forecast').innerHTML = [2026,2027,2028,2029,2030].map(year => {
      const r = calcCIICore({ ...arg, year }, shipParams), cut = Math.max(0, 1 - r.d3 / r.attained) * 100;
      return `<tr><td>${year}</td><td>${r.req.toFixed(2)}</td><td><b>${r.rating}</b></td><td>${cut ? `${cut.toFixed(1)}%` : 'не потрібне'}</td></tr>`;
    }).join('');
  };
  ['input','change','click'].forEach(t => document.addEventListener(t, () => setTimeout(forecast)));
  forecast();

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
}
