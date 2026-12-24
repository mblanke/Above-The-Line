---
paths:
  - "Data/campaign/**"
  - "Tools/campaign_gen/**"
---
# Campaign data rules
- Schema lives in `docs/build-plan.md` §12.2. Change the doc first, then the tables.
- CSV: valid, quoted where needed, ISO dates, never drop columns. JSON: 2-space, sorted keys.
- Historical pilots: `is_historical=1`, and `date_status_changed` must match a source.
- Award and rank rules are data. A rule with no `source_ref` is rejected by `gen_oob.py`.
- Player-caused divergence from history is logged, never silently overwritten.
