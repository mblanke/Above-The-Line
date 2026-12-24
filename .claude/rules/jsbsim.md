---
paths:
  - "Data/aircraft/**"
  - "Tools/fm_validate/**"
---
# Flight model rules
- One JSBSim XML per type in `Data/aircraft/<slug>/<slug>.xml`, engines in `Data/aircraft/engine/`; validation targets in
  `Data/aircraft/validation.csv` (slug, metric, target, tol_pct, source_ref).
- Every coefficient has a comment: `<!-- SRC: Windsock DF 23 p.12 -->` or `<!-- EST: from Nieuport 17 -->`.
- Rotary engines get the gyroscopic moment term (I_engine × ω × body rate). The nose must
  drop turning right and rise turning left (Mason, Bruce); `tests/test_camel.py` enforces it.
- Wing-warping types: no aileron surfaces; roll authority from the warp table.
- `validate.py` must pass at ±5 % before any XML change is committed.
