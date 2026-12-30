// Розширений словник термінів із пошуком за групами
const G = {
  'Конвенції та організації': [
    ['IMO','International Maritime Organization','Спеціалізована установа ООН з безпеки судноплавства та захисту моря від забруднення.'],
    ['MARPOL, Додаток VI','Правила запобігання забрудненню повітря з суден','Регулює SOx, NOx, озоноруйнівні речовини, енергоефективність і вуглецеву інтенсивність.'],
    ['MEPC','Marine Environment Protection Committee','Комітет IMO, що ухвалює природоохоронні поправки та керівництва.'],
    ['SEEMP','Ship Energy Efficiency Management Plan','Судновий план управління енергоефективністю; для CII містить порядок досягнення вимоги та коригувальні дії.'],
    ['PSC','Port State Control','Контроль держави порту за відповідністю іноземних суден міжнародним вимогам, аж до затримання.']],
  'Енергоефективність': [
    ['EEDI','Energy Efficiency Design Index','Конструктивний індекс нового судна, г CO₂ на одиницю транспортної роботи; не має перевищувати Required EEDI.'],
    ['EEXI','Energy Efficiency Existing Ship Index','Технічний індекс енергоефективності наявного судна, аналог EEDI.'],
    ['CII','Carbon Intensity Indicator','Щорічний експлуатаційний показник вуглецевої інтенсивності судна від 5000 GT з рейтингом A–E.'],
    ['AER','Annual Efficiency Ratio','Річні викиди CO₂ (г), поділені на добуток дедвейту та пройдених миль.'],
    ['cgDIST','Capacity Gross Tonnage Distance','Аналог AER, де місткість виражена валовою місткістю (GT).'],
    ['EPL / ShaPoLi','Engine / Shaft Power Limitation','Обмеження потужності двигуна або потужності на гребному валу для виконання EEXI.'],
    ['SFC','Specific Fuel Consumption','Питома витрата палива, г/кВт·год.'],
    ['MCR','Maximum Continuous Rating','Максимальна тривала потужність двигуна.'],
    ['DWT / GT','Deadweight / Gross Tonnage','Дедвейт — вантажопідйомність у тоннах; GT — безрозмірний показник загального об’єму судна.']],
  'Паливо та викиди': [
    ['C_F','Carbon conversion factor','Тонни CO₂ на тонну спаленого палива.'],
    ['LCV','Lower Calorific Value','Нижча теплота згоряння, МДж/г або МДж/т.'],
    ['TtW / WtT / WtW','Tank-to-Wake / Well-to-Tank / Well-to-Wake','Викиди на борту; викиди виробництва й постачання; повний цикл як їх сума.'],
    ['CO₂-екв','Еквівалент CO₂','Сума CO₂, CH₄ і N₂O з урахуванням потенціалу глобального потепління.'],
    ['Methane slip','Витік метану','Частка газового палива, що виходить із двигуна незгорілою.'],
    ['SOx, NOx, PM','Оксиди сірки, оксиди азоту, тверді частинки','Забруднювачі повітря з продуктами згоряння.'],
    ['ECA / SECA','Emission Control Area','Район із жорсткішими межами викидів; у SECA паливо містить не більше 0,10% сірки.'],
    ['Tier I–III','Рівні норм NOx','Межі залежать від частоти обертання двигуна та дати побудови судна; Tier III діє у відповідних ECA.'],
    ['EGCS','Exhaust Gas Cleaning System','Скрубер, що очищає відхідні гази від SOx.'],
    ['OPS','Onshore Power Supply','Берегове електроживлення судна під час стоянки.']],
  'Регулювання ЄС та ціна викидів': [
    ['EU MRV','Monitoring, Reporting and Verification','Моніторинг, звітність і перевірка викидів за Регламентом (ЄС) 2015/757.'],
    ['EU ETS','Emissions Trading System','Система торгівлі квотами; судноплавство охоплюється з 2024 року.'],
    ['EUA','European Union Allowance','Квота на викид однієї тонни CO₂-екв.'],
    ['FuelEU Maritime','Регламент (ЄС) 2023/1805','Обмежує середньорічну WtW-інтенсивність енергії, спожитої судном.'],
    ['CB','Compliance Balance','Баланс відповідності FuelEU: профіцит або дефіцит, г або т CO₂-екв.'],
    ['Pooling / Banking / Borrowing','Механізми гнучкості FuelEU','Об’єднання балансів суден, перенесення профіциту та авансове використання наступного періоду з обмеженнями.'],
    ['RFNBO','Renewable Fuels of Non-Biological Origin','Відновлювані палива небіологічного походження, зокрема на основі водню.']],
  'Внутрішній водний транспорт та економіка': [
    ['ES-TRIN','European Standard for Technical Requirements for Inland Navigation','Європейські технічні вимоги до суден внутрішнього плавання.'],
    ['Stage V','Регламент (ЄС) 2016/1628','Норми викидів двигунів позадорожньої техніки, зокрема суден внутрішнього плавання.'],
    ['ISO 14083','Стандарт обліку викидів транспортних ланцюгів','Методика розрахунку викидів перевезень, зокрема на тонно-кілометр.'],
    ['NPV','Net Present Value','Чиста приведена вартість заходу з урахуванням ставки дисконтування.'],
    ['Окупність','Payback period','Кількість років, за які економія повертає вкладення, без дисконтування.']]
};

export function initGlossary() {
  const box = document.getElementById('glossary');
  const draw = q => {
    box.innerHTML = Object.entries(G).map(([group, items]) => {
      const found = items.filter(x => x.join(' ').toLowerCase().includes(q));
      return found.length ? `<h5 class="font-bold mt-4 mb-2">${group}</h5><dl class="grid md:grid-cols-2 gap-3">${found.map(([t, full, d]) => `<div class="p-3 bg-slate-50 rounded-xl"><dt><b>${t}</b> <span class="text-slate-500">${full}</span></dt><dd>${d}</dd></div>`).join('')}</dl>` : '';
    }).join('') || '<p>Нічого не знайдено. Спробуйте скорочення, наприклад CII.</p>';
  };
  document.getElementById('glossary-search').oninput = e => draw(e.target.value.trim().toLowerCase());
  draw('');
}
