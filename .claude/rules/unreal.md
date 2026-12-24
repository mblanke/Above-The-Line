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
- Flight state comes from JSBSim's own `JSBSimMovementComponent`. It ticks on the game thread; leave it there
  until a profile shows it costs more than 1 ms with 8 aircraft.
- Gameplay logic reads rule tables from `Data/campaign/*.json`; never hard-code
  thresholds, dates, or unit names in C++.
- M1 to M4 build on the MacBook; NvRTX and release packaging are Kronos only.
