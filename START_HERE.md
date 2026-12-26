# Start here (Kronos, Windows)

Work moved from the claude.ai chat to Kronos after commit `7872c5f`. Only one copy is worked on at a time.
Run everything in **PowerShell**.

## 1. Tools
```powershell
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS.LTS -e
winget install --id Python.Python.3.12 -e
```
Close PowerShell and open it again. Check: `git --version; node --version; python --version` prints three versions.

## 2. Project
Put `above-the-lines.zip` in Downloads, then:
```powershell
mkdir C:\dev -Force; cd C:\dev
Expand-Archive "$HOME\Downloads\above-the-lines.zip" -DestinationPath . ; cd above-the-lines
git status --short; git log --oneline -3
python -m venv .venv; .\.venv\Scripts\python -m pip install -r Tools\requirements.txt
cd Prototype; npm install; npx playwright install chromium; cd ..\Models; npm install; cd ..
```
If `git status` lists many files as changed, it is only line endings: run `git config core.autocrlf false; git reset --hard`.

## 3. Prove it works
```powershell
cd Prototype; npm test; cd ..                       # expect: pass 11, fail 0
.\.venv\Scripts\python Prototype\serve.py           # the game opens in the browser. Ctrl+C stops it
```

## 4. Hand over to Claude Code
```powershell
claude
```
Then say: `Read CLAUDE.md and docs/tasks.md, then do the first open task.`

Undo everything: delete `C:\dev\above-the-lines` and the terrain folder. Nothing else is changed apart from the three tools.
