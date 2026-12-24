---
paths:
  - "Game/**/*.cpp"
  - "Game/**/*.h"
  - "Game/**/*.uproject"
  - "Game/**/*.uplugin"
  - "Game/**/*.Build.cs"
---
# Unreal rules
- UE5 coding standard: `U`/`A`/`F`/`I` prefixes, `TObjectPtr<>`, `UPROPERTY` on all
  UObject pointers, no raw `new` for UObjects.
- RTX/DLSS/Nanite-Windows-only code behind `#if PLATFORM_WINDOWS`; plugins get
  `"PlatformAllowList": ["Win64"]` in the .uproject so the Mac editor still opens.
- Flight state comes from the JSBSim bridge on a worker thread; game thread only
  reads interpolated state. Never call JSBSim from the game thread.
- Gameplay logic reads rule tables from `Data/campaign/*.json`; never hard-code
  thresholds, dates, or unit names in C++.
- Build on Kronos only. On the Mac, stop at "compiles in vanilla UE5 editor".
