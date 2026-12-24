---
name: next-task
description: Do the next open task in docs/tasks.md, prove it, commit, and stop
argument-hint: [task number, optional]
disable-model-invocation: true
---
1. Read `docs/tasks.md`, `docs/restart-plan.md` and `docs/feel-log.md`. Take task `$ARGUMENTS`, or the first unticked task in the
   current milestone. Never start a milestone while the one before it is open. Research tasks may run at any time.
2. If it is marked **You**, say in two or three lines what the user must do, then offer the first open research task. Stop.
3. Check `git status` is clean and say which task you are doing and how you will prove it. For an L task, plan first.
4. Do the task and nothing beyond it. Put ideas for later under "Later" at the end of `docs/tasks.md`.
5. Run the Proof and show its real output. If it fails, fix the cause. Never loosen a tolerance or edit a test to pass.
   If you cannot pass it, leave the box open and write what blocked you under the task.
6. Tick the box, add one line with the measured result, commit, push, and stop.
