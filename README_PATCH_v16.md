# EcoShip Calc Pro — CESNI Patch v16

Розпакуйте вміст цього архіву поверх вашої папки `ecoship-calc-pro/` із заміною файлів:
- `data/regulations.json` — додано окремі записи для ES-TRIN 2025/1, ES-TRIN 2027/1 (резолюція CESNI 2026-II-1), ES-RIS 2027/1 (резолюція CESNI 2026-II-2) та рамки ES-QIN.
- `data/source-status.json` — додано офіційні джерела CESNI із датою перевірки `2026-12-30`.
- `docs/METHODOLOGIES_IWT_CESNI_UPDATE.md` — оновлений розділ для заміни `## IWT — ...` у `docs/METHODOLOGIES.md`.

Після розпакування рекомендується видалити дубль `data/methodologies (1).json` (якщо він є в репозиторії) та запустити `scripts/check.py` і тести.
