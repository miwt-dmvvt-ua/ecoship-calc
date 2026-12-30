# EcoShip Calc Pro — Максимально розширена версія для GitHub Pages

Професійний інженерно-морський веб-додаток із **8 повними модулями**, **нативними математичними формулами** та **модульною архітектурою (`data/*.json` + `js/engine.js` + `js/app.js`)**.

## Структура репозиторію
```text
ecoship-calc-pro/
├── .github/workflows/deploy.yml   # Авто-валідація JSON + деплой на GitHub Pages
├── data/
│   ├── regulations.json           # Реєстр 19 нормативів IMO / EU / UA
│   ├── ship-parameters.json       # Референсні лінії EEDI/CII (a, c, d1–d4) та z-фактори
│   └── emission-factors.json      # C_F, LCV, WtT, TtW, WtW та NOx Tier I–III
├── css/style.css                  # Інженерно-морська тема + дроби + @media print
├── js/engine.js                   # Чисте математичне ядро (ES Module)
├── js/app.js                      # UI-контролер, Chart.js, anime.js, пресети
├── index.html                     # Повний інтерфейс (8 модулів)
├── package.json
└── README.md
```

## 8 інженерних модулів
1. **Огляд та Нормативи** — KPI-картки + матриця з пошуком і фільтром (`IMO / EU / UA`).
2. **EEDI / EEXI (MARPOL Annex VI)** — повна нативна формула, `PASS / FAIL` та розрахунок **EPL / ShaPoLi**.
3. **CII (Рейтинг A–E)** — шкала `d1–d4`, маркер рейтингу та прогноз на 2024–2028 роки.
4. **FuelEU Maritime & IMO LCA** — конструктор мульти-палива + берегове живлення OPS, `Compliance Balance`, штраф та графік до 2050 року.
5. **EU MRV (2015/757) & EU ETS** — 4 обов'язкові показники + фінансове навантаження EUA (вкл. 100% з 2026).
6. **IWT (Річкові судна)** — `g CO₂/т·км`, перевірка `Stage V / ES-TRIN` та екологічна марка.
7. **Контроль сірки (SOx)** — відповідність `ISO 8217:2024` / `Директива 2016/802/ЄС`.
8. **NOx Technical Code 2008** — розрахунок граничних викидів **Tier I / Tier II / Tier III** за обертами двигуна $n$ (об/хв).

## Як оновлювати законодавство
Відредагуйте відповідний JSON-файл у папці `data/` прямо через веб-інтерфейс GitHub — GitHub Actions автоматично перевірить синтаксис і оновить сайт на GitHub Pages.

## Запуск

`start.bat` (Windows) або `./start.sh`, потрібен Python 3. Пряме відкриття index.html не працює (ES-модулі).

## Стилі

Після зміни класів: `npm run build:css`.

## Автоматична перевірка джерел

Курс НБУ запитується під час відкриття вкладки. `.github/workflows/check-sources.yml` щодня фіксує зміни на сторінках джерел; значення в `data/eco.json` оновлюються вручну після перевірки. У налаштуваннях репозиторію дозвольте Actions запис (Read and write permissions).

## Публікація та тести

Settings → Pages → Source: **GitHub Actions**. Кожен push у `main` запускає тести й публікує сайт; за невдалих тестів публікації не буде. Ставки портів можна один раз внести в `data/port-rates.json`.
