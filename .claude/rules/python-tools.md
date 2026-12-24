---
paths:
  - "Tools/**/*.py"
---
# Python tooling rules
- Python 3.11, type hints on every public function, ruff clean.
- CLI scripts use argparse, support `--dry-run`, print where output lands.
- GDAL calls go through subprocess with explicit argument lists, never shell strings.
- Every script has a module docstring: where to run, install, run, expected output, rollback.
- Tests in `Tools/<pkg>/tests/`, pytest, no network in tests (use fixtures).
