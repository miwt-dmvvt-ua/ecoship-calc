# EcoShip Calc — Калькулятор екологоенергоефективності суден

Статичний веб-додаток (SPA) для інженерів-суперінтендантів, фахівців морської адміністрації та екологічного аудиту. Повністю готовий до автоматичного розгортання на **GitHub Pages**.

## Структура проєкту

```text
ecoship-calc/
├── .github/workflows/deploy.yml   # Авто-валідація JSON + деплой на GitHub Pages
├── data/
│   ├── regulations.json           # Реєстр IMO / EU / UA
│   ├── emission-factors.json      # C_F, LCV, WtT, TtW (FuelEU / MARPOL)
│   └── cii-parameters.json        # Референсні лінії CII (a, c, d1–d4)
├── css/style.css                  # Інженерно-морська тема + @media print
├── js/engine.js                   # Математичне ядро (EEDI, EEXI, CII, FuelEU, MRV, ETS, IWT)
├── js/app.js                      # UI-контролер, Chart.js, anime.js
└── index.html                     # Головна сторінка
```

## Як оновлювати законодавство та методики

Щоб оновити коефіцієнти викидів, цільові показники FuelEU чи параметри CII — відредагуйте відповідний JSON-файл у папці `data/`. Workflow автоматично перевірить синтаксис JSON і перепублікує сайт на GitHub Pages.

## Деплой на GitHub Pages

1. Створіть репозиторій на GitHub та завантажте вміст цього архіву в гілку `main`.
2. Перейдіть у **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Дочекайтесь завершення workflow `Validate & Deploy EcoShip Calc to GitHub Pages`.
