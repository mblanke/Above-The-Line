# Start here (MacBook)

**Before you code: fly the prototype.** The link is in the claude.ai Project, or run it locally:

```bash
cd ~/dev/above-the-lines/Prototype/game && python3 -m http.server 8080    # then open http://localhost:8080
```

Fly the April 1917 campaign as far as you can, then a quick fight with **Full control**. Write what felt wrong in `docs/feel-log.md`.
That note is worth more than anything else you can do.

## 1. Put the repo in place (Terminal)

```bash
mkdir -p ~/dev && cd ~/dev && unzip ~/Downloads/above-the-lines.zip && cd above-the-lines
git log --oneline                    # expect the commits, newest first
scripts/bootstrap_mac.sh             # Homebrew tools, Python venv, Claude Code
source .venv/bin/activate
python Tools/fm_validate/validate.py all && pytest Tools -q
(cd Prototype && npm test)
```

Expected: 13 PASS lines across three aircraft, `9 passed`, then `# pass 8`. The last takes a few minutes.
Rollback: delete `~/dev/above-the-lines` and the two aliases the script added to `~/.zshrc`.

```bash
gh auth login && gh repo create mblanke/above-the-lines --private --source . --push
gh repo view mblanke/above-the-lines --json visibility      # expect PRIVATE
```

## 2. Install the engine (start this first, it is a long download)

1. Xcode **26.1.1**. Epic lists 26.0 as the minimum and says 26.4 does **not** work. Then:
   `sudo xcode-select -s /Applications/Xcode.app && xcodebuild -version`
2. Epic Games Launcher > Unreal Engine > Library > **5.8**. Not 5.9.
3. macOS must be 14.5 or newer: `sw_vers -productVersion`

## 3. Go

```bash
cd ~/dev/above-the-lines && claude
```

Then type `/next-task`. It reads `docs/tasks.md`, does the first open task, proves it, commits and stops.
Repeat. Tasks marked **You** need your hands or your eyes.
