# EcoShip Calc Pro v4.1 — Professional compliance calculator

Інженерно-морський веб-додаток: **EEDI/EEXI, CII (+corrections), FuelEU, EU MRV/ETS, SEEMP Part III, IWT, SOx, NOx**.  
Документація для суперінтенданта: FuelEU MP checklist, BIMCO clauses overview, UK ETS.

> Indicative engineering tool — not a substitute for RO/verifier/THETIS/METS submissions or legal advice.

## Modules (app)

1. Overview + regulations matrix  
2. EEDI / EEXI + EPL  
3. CII + MEPC.355 corrections, Z to 2030  
4. FuelEU WtW + deficit escalator  
5. EU MRV & EU ETS (scope, non-CO₂)  
6. **SEEMP Part III** (3-year required CII, CAP, measures)  
7. IWT / SOx / NOx  
8. Registry + compliance JSON export  

## Docs (for GitHub / office)

| File | Content |
|------|---------|
| [docs/FUELEU_MP_CHECKLIST.md](docs/FUELEU_MP_CHECKLIST.md) | Field checklist Part A–E (EU 2024/2031) |
| [docs/BIMCO_CLAUSES.md](docs/BIMCO_CLAUSES.md) | ETS / CII / FuelEU / MoA / SHIPMAN / BARECON summary |
| [docs/UK_ETS.md](docs/UK_ETS.md) | UK domestic maritime ETS from Jul 2026 |
| [docs/METHODOLOGIES.md](docs/METHODOLOGIES.md) | Calculation notes |

## Run

```bash
./start.sh          # or start.bat — needs Python 3 HTTP server
npm run build:css   # after Tailwind class changes
node --test tests/engine.test.mjs
```

## Structure

```text
data/*.json       # factors, Z, fuels, regulations
js/engine.js      # pure math core v4
js/app.js         # UI
docs/             # compliance reference (this release)
.github/workflows # Pages deploy + JSON validate
```

## License

MIT
