// Модулі: Україна, викиди, паливна економія та рішення, зони ECA, відповідальність, портові збори
import { calcCIICore } from './engine.js';
const $ = id => document.getElementById(id);
const n = id => Math.max(0, parseFloat($(id).value) || 0);
const f = (x, d = 1) => Number.isFinite(x) ? x.toLocaleString('uk-UA', { maximumFractionDigits: d }) : '—';
const inp = (id, label, v, extra = '') => `<label>${label}<input id="${id}" type="number" min="0" step="any" value="${v}" ${extra} class="field-input"></label>`;
const grid = s => `<div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">${s}</div>`;
const card = (t, s) => `<div class="ui-card p-5 space-y-3"><h3 class="font-bold text-lg">${t}</h3>${s}</div>`;
const table = (head, id, rows = '') => `<div class="overflow-x-auto"><table class="ui-table w-full text-left"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody id="${id}">${rows}</tbody></table></div>`;
const link = (u, t) => `<a class="underline text-sky-800" target="_blank" rel="noopener" href="${u}">${t}</a>`;

// Оцінки 1–5 (право, фінанси, інфраструктура, кадри) — попередні, редагуються користувачем
const STEPS = [
  ['Контроль виконання Додатка VI МАРПОЛ (чинний для України з 29.01.2010), перевірки палива', 'Морська адміністрація, класифікаційні товариства; пробовідбір і лабораторії', [4,3,3,3]],
  ['Національна система моніторингу палива та CO₂ суден, гармонізована з IMO DCS та EU MRV', 'Мінрозвитку, морська адміністрація; цифровий реєстр, верифікатори', [3,3,3,3]],
  ['Правила для внутрішнього водного транспорту (CESNI ES-TRIN 2025/1 → 2027/1, ES-RIS 2027/1, ES-QIN, двигуни Stage V)', 'Мінрозвитку, судновласники; лізинг і донорські кошти на двигуни', [3,2,2,3]],
  ['Берегове електроживлення (OPS) у морських і дунайських портах', 'АМПУ, оператори терміналів, енергокомпанії; захищені мережі', [2,1,1,3]],
  ['Бункерування біопаливом та підготовка до e-палив', 'Виробники біопалив, порти; стандарти якості та сертифікати сталості', [2,2,2,2]],
  ['Приймання відходів і залишків скруберів у портах', 'АМПУ, ліцензовані оператори; план поводження з відходами', [4,3,3,4]],
  ['Підготовка екіпажів та інспекторів з енергоефективності й альтернативних палив', 'Морські заклади освіти, тренажерні центри', [4,3,3,4]]
];
const MEASURES = [['Очищення корпусу та гвинта',60000,5,2],['Оптимізація маршруту й прибуття «точно в строк»',40000,5,3],['Насадки на гвинт / енергозберігальні пристрої',600000,4,10],['Вітрові рушії',2500000,8,15],['Повітряне змащення корпусу',2000000,5,15]];

export function initEco(data) {
  // Значення переносяться з калькуляторів, доки користувач не змінив поле вручну
  const num = id => parseFloat(($(id)?.textContent || '').replace(/[^\d,.-]/g, '').replace(',', '.'));
  const sync = () => {
    const set = (id, v) => { const el = $(id); if (el && !el.dataset.manual && Number.isFinite(v)) el.value = +v.toFixed(2); };
    const val = id => parseFloat($(id)?.value);
    set('p-fuel', val('cii-fc')); set('d-fc', val('cii-fc')); set('d-v', val('eedi-vref'));
    set('d-v2', val('eedi-vref') * 0.9); set('l-ghg', num('fueleu-actual'));
    const rows = [...document.querySelectorAll('.fuel-row')];
    let e = val('fueleu-ops') * 3600 || 0;
    rows.forEach(r => { const x = data.fuels.find(k => k.id === r.querySelector('.fuel-type').value); if (x) e += x.lcv * r.querySelector('.fuel-mass').value; });
    set('l-cb', Math.max(0, (num('fueleu-actual') - data.target($('fueleu-year').value)) * e / 1e6));
  };
  const main = document.querySelector('main'), nav = document.querySelector('#sidebar nav'), titles = {};
  const tab = (id, title, html) => {
    titles[id] = [title, ''];
    nav.insertAdjacentHTML('beforeend', `<button class="nav-btn text-slate-300 px-3 py-2 rounded-lg text-sm font-semibold" data-tab="${id}">${title}</button>`);
    main.insertAdjacentHTML('beforeend', `<section id="tab-${id}" class="module-panel hidden space-y-4">${html}</section>`);
  };
  tab('ua', 'Кроки для України', card('Аналіз можливості виконання та забезпечення', '<p>Оцініть кожен крок від 1 до 5. Початкові бали є попередньою експертною оцінкою, а не офіційними даними.</p>' +
    table(['Крок і забезпечення','Право','Фінанси','Інфраструктура','Кадри','Висновок'], 'ua-body', STEPS.map(([s, r, v], i) => `<tr><td class="min-w-[20rem]"><b>${s}</b><br><span class="text-slate-600">${r}</span></td>${v.map((x, j) => `<td><input id="ua-${i}-${j}" aria-label="Оцінка" type="number" min="1" max="5" value="${x}" class="field-input" style="width:5rem"></td>`).join('')}<td id="ua-r${i}"></td></tr>`).join('')) + '<p id="ua-sum" class="font-bold"></p>'));
  tab('pollutants', 'Шкідливі викиди', card('Викиди з продуктами згоряння (дизельні двигуни, рідке паливо)', grid(inp('p-fuel','Паливо, т',1000) + inp('p-s','Сірка, % мас.',0.5) + inp('p-nox','NOx, г/кВт·год',14.4) + inp('p-sfc','Питома витрата, г/кВт·год',175,'') + inp('p-co','CO, кг/т (орієнтовно)',2.6) + inp('p-pm','PM, кг/т (орієнтовно)',4)) + table(['Речовина','Викиди, т'], 'p-body')));
  tab('decision', 'Економія та рішення', card('Автоматичний висновок щодо судна', '<ul id="d-summary" class="list-disc pl-5 space-y-1"></ul>') + card('Зниження швидкості', grid(inp('d-v','Швидкість зараз, вуз',14) + inp('d-v2','Нова швидкість, вуз',12.5) + inp('d-fc','Річна витрата палива, т',5800) + inp('d-price','Ціна палива, $/т',600) + inp('d-days','Ходові дні на рік',220) + inp('d-hire','Вартість доби судна, $',14000)) + '<p id="d-slow" class="font-semibold"></p>') +
    card('Порівняння заходів', '<p>Вартість і ефект є припущеннями: замініть їх пропозиціями постачальників.</p>' + grid(inp('d-rate','Ставка дисконтування, %',10)) + table(['Захід','Вартість, $','Економія палива, %','Строк служби, років','Окупність, років','NPV, $'], 'd-body', MEASURES.map(([m, ...v], i) => `<tr><td>${m}</td>${v.map((x, j) => `<td><input id="d-${i}-${j}" aria-label="${m}" type="number" min="0" value="${x}" class="field-input"></td>`).join('')}<td id="d-p${i}"></td><td id="d-n${i}"></td></tr>`).join('')) + '<p id="d-advice" class="p-3 rounded-lg bg-sky-50 font-semibold"></p>'));
  tab('zones', 'Зони викидів', card('Райони контролю викидів (ECA)', `<p>Статус обчислюється на сьогоднішню дату. Дані перевірено ${data.checked}. Чорне море не є ECA: глобальний ліміт сірки 0,50%.</p>` + table(['Район','Контроль','Ліміт 0,10% S з','Статус','Джерело'], 'z-body')));
  tab('liability', 'Штрафи та санкції', card('Калькулятор фінансових наслідків', grid(inp('l-eua','Нестача квот EU ETS, т CO₂',0) + inp('l-cb','Дефіцит FuelEU, т CO₂-екв',0) + inp('l-ghg','Фактична інтенсивність, г/МДж',91.6) + inp('l-years','Рік дефіциту поспіль',1)) + '<p id="l-out" class="font-semibold"></p><p>ETS: €100 за тонну понад здані квоти (без індексації), обов’язок здати квоти зберігається. FuelEU: €2400 за тонну VLSFO-еквівалента, плюс 10% за кожен наступний рік дефіциту поспіль. Повторне порушення може призвести до заборони заходу в порти ЄС.</p>') +
    card('Санкційна перевірка судна та контроль держави порту', '<p>Перевірте IMO-номер у кожному з джерел перед фрахтуванням чи заходом у порт.</p><ul class="space-y-1">' + data.screening.map(([t, u]) => `<li>${link(u, t)}</li>`).join('') + '</ul>'));
  tab('ports', 'Портові збори', card('Морські порти України (наказ № 316)', `<p>Умовний об’єм V = L × B × H. Чинні ставки залежать від порту та типу судна: візьміть їх з ${link('https://zakon.rada.gov.ua/laws/show/z0930-13', 'чинної редакції наказу')}.</p>` + '<label>Порт<select id="t-port" class="field-input"><option value="">Ввести ставки вручну</option>' + data.ports.map((p, i) => `<option value="${i}">${p.name}</option>`).join('') + '</select></label>' + grid(inp('t-l','Довжина L, м',180) + inp('t-b','Ширина B, м',28) + inp('t-h','Висота борту H, м',15)) + grid(['Корабельний','Причальний (×доби)','Якірний (×доби)','Канальний (×проходи)','Маяковий','Адміністративний'].map((t, i) => inp('t-r' + i, `${t}, $/м³`, 0) + inp('t-m' + i, `${t}: кількість`, i === 2 ? 0 : 1)).join('') + inp('t-san','Санітарний збір, $',0)) + '<p id="t-out" class="font-bold"></p><p id="t-fx" class="text-slate-600">Курс НБУ завантажується…</p>') +
    card('Контроль актуальності джерел', '<ul id="t-src" class="space-y-1"></ul>'));

  let fx = 0, eur = 0;
  $('t-port').onchange = e => { data.ports[e.target.value]?.rates.forEach((v, i) => { $('t-r' + i).value = v; }); calc(); };
  const conclude = () => {
    const out = [], rating = $('cii-rating-badge').textContent;
    out.push($('kpi-eedi-badge').textContent.includes('PASS') ? 'EEDI/EEXI: відповідає.' : 'EEDI/EEXI: не відповідає — перевірити обмеження потужності (EPL/ShaPoLi) або енергозберігальні пристрої.');
    out.push(rating === 'E' ? 'CII E: потрібен план коригувальних дій у SEEMP.' : rating === 'D' ? 'CII D: три роки поспіль потребують плану коригувальних дій.' : `CII ${rating}: коригувальний план не потрібен.`);
    out.push(n('l-cb') > 0 ? `FuelEU: дефіцит ${f(n('l-cb'))} т CO₂-екв — порівняти біопаливо, пулінг і банкінг.` : 'FuelEU: дефіциту немає.');
    $('d-summary').innerHTML = out.map(x => `<li>${x}</li>`).join('');
  };
  const calc = () => {
    sync();
    let ready = 0;
    STEPS.forEach((_, i) => {
      const a = [0,1,2,3].map(j => Math.min(5, Math.max(1, n(`ua-${i}-${j}`)))), avg = a.reduce((x, y) => x + y) / 4;
      const weak = ['право','фінанси','інфраструктуру','кадри'][a.indexOf(Math.min(...a))];
      if (avg >= 3) ready++;
      $(`ua-r${i}`).textContent = `${f(avg)} — ${avg >= 3 ? 'реально за 1–2 роки' : avg >= 2 ? 'потребує 3–5 років' : 'довгостроково'}; посилити ${weak}`;
    });
    $('ua-sum').textContent = `Готові до швидкого запуску: ${ready} з ${STEPS.length}.`;
    const t = n('p-fuel'), sfc = n('p-sfc') || 175;
    $('p-body').innerHTML = [['SOx (як SO₂)', t * n('p-s') / 100 * 2 * 0.97753], ['NOx', t * n('p-nox') / sfc], ['CO', t * n('p-co') / 1000], ['Тверді частинки PM', t * n('p-pm') / 1000], ['CO₂ (C_F 3,114)', t * 3.114]].map(([a, b]) => `<tr><td>${a}</td><td>${f(b, 2)}</td></tr>`).join('');
    const v = n('d-v'), v2 = n('d-v2'), fc = n('d-fc'), price = n('d-price');
    if (v && v2) {
      const fc2 = fc * (v2 / v) ** 2, extra = n('d-days') * (v / v2 - 1);
      const net = (fc - fc2) * price - extra * n('d-hire');
      $('d-slow').textContent = `Той самий пробіг: паливо ${f(fc2)} т, економія CO₂ ${f((fc - fc2) * 3.114)} т, додаткових діб ${f(extra)}, чистий ефект $${f(net, 0)}. ${net > 0 ? 'Зниження швидкості вигідне.' : 'Лише за фрахтової ставки або штрафів, що перекривають втрату часу.'}`;
    }
    const r = n('d-rate') / 100;
    const res = MEASURES.map(([name], i) => {
      const [cost, pct, life] = [0,1,2].map(j => n(`d-${i}-${j}`)), save = fc * pct / 100 * price;
      let npv = -cost; for (let y = 1; y <= life; y++) npv += save / (1 + r) ** y;
      $(`d-p${i}`).textContent = save ? f(cost / save) : '—'; $(`d-n${i}`).textContent = f(npv, 0);
      return { name, npv, pct };
    }).filter(x => x.npv > 0).sort((a, b) => b.npv - a.npv);
    let cii = '';
    if (data.shipParams) {
      const arg = { type: $('eedi-ship-type').value, year: +$('cii-year').value, cf: n('cii-cf') || 3.114, dist: n('cii-dist') || 1, cap: n('cii-cap') || 1 };
      const keep = res.reduce((k, x) => k * (1 - x.pct / 100), 1);
      cii = ` CII поточного судна: ${calcCIICore({ ...arg, fc: n('cii-fc') }, data.shipParams).rating} → ${calcCIICore({ ...arg, fc: n('cii-fc') * keep }, data.shipParams).rating}.`;
    }
    $('d-advice').textContent = res.length ? `Рекомендація: впровадити в такому порядку — ${res.map(x => x.name).join('; ')}.${cii} Ефекти заходів не складаються повністю, перевірте сумісність.` : 'За цих припущень жоден захід не окуповується.';
    conclude();
    const g = n('l-ghg') || 91.6;
    const repeat = 1 + Math.max(0, n('l-years') - 1) / 10;
    $('l-out').textContent = `Орієнтовно: ETS €${f(n('l-eua') * 100, 0)}, FuelEU €${f(n('l-cb') * 1e6 / (g * 41000) * 2400 * repeat, 0)}.${eur ? ` Разом ≈ ${f((n('l-eua') * 100 + n('l-cb') * 1e6 / (g * 41000) * 2400 * repeat) * eur, 0)} грн.` : ''}`;
    const vol = n('t-l') * n('t-b') * n('t-h');
    const usd = [0,1,2,3,4,5].reduce((s, i) => s + n('t-r' + i) * n('t-m' + i) * vol, n('t-san'));
    $('t-out').textContent = `V = ${f(vol, 0)} м³. Разом: $${f(usd, 2)}${fx ? ` ≈ ${f(usd * fx, 2)} грн` : ''}.`;
  };

  // Дані «на дату звернення»: запит при кожному відкритті вкладки
  const refresh = async () => {
    const today = new Date().toISOString().slice(0, 10);
    $('z-body').innerHTML = data.zones.map(([name, what, from]) => `<tr><td>${name}</td><td>${what}</td><td>${from.split('-').reverse().join('.')}</td><td><b>${from <= today ? 'Діє' : 'Ще не застосовується'}</b></td><td>${link(data.zoneSource, 'DNV / IMO')}</td></tr>`).join('');
    try {
      const [x] = await (await fetch('https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?valcode=USD&json', { cache: 'no-store' })).json();
      fx = x.rate; $('t-fx').textContent = `Курс НБУ на ${x.exchangedate}: ${x.rate} грн/$.`;
      const [y] = await (await fetch('https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?valcode=EUR&json', { cache: 'no-store' })).json();
      eur = y.rate;
    } catch { fx = 0; $('t-fx').textContent = 'Курс НБУ недоступний, суму показано лише в доларах.'; }
    try {
      const s = await (await fetch('./data/source-status.json', { cache: 'no-store' })).json();
      $('t-src').innerHTML = s.sources.map(x => `<li>${link(x.url, x.name)}: ${x.ok ? (x.changed ? `сторінка змінилася ${x.changed}, перевірте дані` : 'змін не зафіксовано') : 'не вдалося перевірити'} (${x.checked || 'ще не перевірялося'})</li>`).join('');
    } catch { $('t-src').textContent = 'Журнал перевірки недоступний.'; }
    calc();
  };
  main.addEventListener('input', e => { if (e.isTrusted) e.target.dataset.manual = '1'; calc(); });
  main.addEventListener('change', calc);
  $('preset-select').addEventListener('change', () => { main.querySelectorAll('[data-manual]').forEach(el => delete el.dataset.manual); setTimeout(calc); });
  nav.addEventListener('click', refresh);
  refresh();
  return titles;
}
