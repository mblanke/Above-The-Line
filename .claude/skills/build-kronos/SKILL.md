---
description: Build the UE5 editor or game target on Kronos via scripts/build_kronos.ps1
argument-hint: <Editor|Game>
disable-model-invocation: true
---
!`hostname`

If the hostname above is not Kronos, stop. Otherwise delegate to the build-runner
agent with target `$ARGUMENTS` and relay its report unchanged.
