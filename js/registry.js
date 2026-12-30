// Реєстр суден: localStorage, експорт CSV, резервні копії, журнал дій
const KEY = 'ecoship-registry';
const $ = id => document.getElementById(id);
const read = () => {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d?.items) return d; } catch { /* порожнє сховище */ }
  return { items: [], log: [] };
};
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fields = () => [...document.querySelectorAll('.module-panel:not(#tab-registry):not(#tab-dashboard) :is(input,select)[id]')];

function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}

export function initRegistry(toast) {
  const write = (d, action) => {
    d.log = [`${new Date().toLocaleString('uk-UA')} — ${action}`, ...d.log].slice(0, 30);
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { toast('Браузер не дозволяє зберегти дані', 'error'); }
    render();
  };
  function render() {
    const d = read(), q = $('reg-search').value.toLowerCase();
    $('reg-body').innerHTML = d.items.filter(x => x.name.toLowerCase().includes(q)).map(x => `<tr>
      <td>${esc(x.name)}</td><td>${esc(x.date)}</td><td>${esc(x.eedi)}</td><td>${esc(x.cii)}</td><td>${esc(x.fueleu)}</td>
      <td class="whitespace-nowrap"><button class="ui-btn" data-load="${esc(x.id)}">Відкрити</button> <button class="ui-btn" data-del="${esc(x.id)}">Видалити</button></td></tr>`).join('')
      || '<tr><td colspan="6">Записів немає. Введіть назву судна та збережіть поточний розрахунок.</td></tr>';
    $('reg-log').innerHTML = d.log.map(l => `<li>${esc(l)}</li>`).join('') || '<li>Дій ще не було.</li>';
  }
  $('reg-save').onclick = () => {
    const name = $('reg-name').value.trim();
    if (!name) return toast('Вкажіть назву судна', 'error');
    const d = read();
    d.items.unshift({
      id: String(Date.now()), name, date: new Date().toLocaleDateString('uk-UA'),
      eedi: $('kpi-eedi-val').textContent, cii: `${$('cii-rating-badge').textContent} (${$('cii-attained-text').textContent})`,
      fueleu: $('fueleu-actual').textContent,
      values: Object.fromEntries(fields().map(f => [f.id, f.value])),
      fuels: [...document.querySelectorAll('.fuel-row')].map(r => [r.querySelector('.fuel-type').value, r.querySelector('.fuel-mass').value])
    });
    write(d, `збережено «${name}»`);
  };
  $('reg-body').onclick = e => {
    const { load, del } = e.target.dataset;
    const d = read(), x = d.items.find(i => i.id === (load || del));
    if (!x) return;
    if (del) {
      if (!confirm(`Видалити «${x.name}»?`)) return;
      d.items = d.items.filter(i => i !== x);
      return write(d, `видалено «${x.name}»`);
    }
    // спочатку види палива, потім поля
    const box = $('fuel-rows-container');
    while (box.children.length < x.fuels.length) $('add-fuel-row-btn').click();
    while (box.children.length > x.fuels.length) box.lastElementChild.remove();
    x.fuels.forEach(([type, mass], n) => {
      box.children[n].querySelector('.fuel-type').value = type;
      box.children[n].querySelector('.fuel-mass').value = mass;
    });
    fields().forEach(f => { if (f.id in x.values) f.value = x.values[f.id]; });
    fields().forEach(f => ['input', 'change'].forEach(t => f.dispatchEvent(new Event(t))));
    toast(`Дані «${x.name}» завантажено в калькулятори`);
  };
  $('reg-search').oninput = render;
  $('reg-csv').onclick = () => {
    const cell = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const rows = [['Судно', 'Дата', 'EEDI', 'CII', 'FuelEU'], ...read().items.map(x => [x.name, x.date, x.eedi, x.cii, x.fueleu])];
    download('ecoship-registry.csv', '\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
  };
  $('reg-backup').onclick = () => download('ecoship-backup.json', JSON.stringify(read()), 'application/json');
  $('reg-restore').onchange = async e => {
    try {
      const d = JSON.parse(await e.target.files[0].text());
      if (!Array.isArray(d.items) || !Array.isArray(d.log) || !d.items.every(x => x.name && x.values && Array.isArray(x.fuels))) throw new Error();
      if (confirm('Замінити поточний реєстр даними з копії?')) write(d, 'відновлено з копії');
    } catch { toast('Файл не є резервною копією реєстру', 'error'); }
    e.target.value = '';
  };
  render();
}
