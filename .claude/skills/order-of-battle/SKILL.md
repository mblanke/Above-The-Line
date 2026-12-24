---
description: Regenerate the historical order of battle and validate every row has a source_ref
---
!`python Tools/campaign_gen/gen_oob.py Data/campaign/oob_source.csv --validate 2>&1 | tail -30`

Report rows generated, rows rejected for missing source_ref, and date-range gaps
per squadron. Hand unsourced rows to the historian agent.
