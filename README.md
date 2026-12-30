# EcoShip Calc Pro v4 — Professional compliance calculator

Інженерно-морський веб-додаток для **EEDI/EEXI, CII (з корекціями), FuelEU Maritime, EU MRV/ETS, SEEMP Part III, IWT, SOx, NOx**. Орієнтований на роботу технічного суперінтенданта та compliance-офісу: єдиний профіль судна, індикативні розрахунки вартості та план дій.

> **Важливо:** результати — **індикативні інженерні розрахунки**. Вони не замінюють верифікацію RO / class, подання до THETIS-MRV чи юридичний advice. Перед аудитом звіряйте фактори з актуальними MEPC / EU текстами та `data/*.json`.

## Модулі

1. **Огляд і нормативи** — KPI + матриця IMO / EU / UA
2. **EEDI / EEXI** — attained/required, EPL / ShaPoLi
3. **CII** — AER, рейтинги A–E, **корекційні фактори MEPC.355(78)** (fi, fm, fc, fj), Z до 2030 (MEPC.400(83))
4. **FuelEU Maritime** — WtW multi-fuel, OPS, compliance balance, **штраф з +10%/рік дефіциту**
5. **EU MRV & EU ETS** — 4 показники MRV, EUA (phase-in, scope 50%/100%, CH4/N2O з 2026)
6. **SEEMP Part III** — required CII на 3 роки, CAP (E×1 / D×3), catalogue measures, прогноз AER після % економії
7. **IWT** — річкові судна
8. **SOx / NOx** — сірка та Technical Code 2008
9. **Реєстр** — localStorage, CSV, backup
10. **Методика** — формули та глосарій

## Архітектура

```text
data/*.json          # нормативи, фактори, Z, палива
js/engine.js         # математичне ядро (ES module) v4
js/app.js            # UI, Chart.js, пресети, експорт compliance package
js/registry.js       # реєстр суден
index.html           # інтерфейс
tests/engine.test.mjs
```

## Запуск

Потрібен локальний HTTP (ES modules): `start.bat` або `./start.sh` (Python 3).

CSS: `npm run build:css` після зміни класів Tailwind.

## Експорт

**Export JSON** формує compliance package v4: судно, період, EEDI, CII (+corrections), FuelEU, ETS, SEEMP snapshot, disclaimer і версії data-файлів.

## Обмеження (свідомо)

- Корекції CII — спрощена модель множників; повний MEPC.355 потребує деталізації по рейсах.
- FuelEU banking/pooling не моделюється (balance + penalty + escalator).
- Немає live-імпорту noon reports — дані вручну або через реєстр.
- EU ETS scope — один коефіцієнт на пакет даних.

## Ліцензія

MIT
