# ABOVE THE LINES

**New here? Open `START_HERE.md`.**

WW1 air-combat simulation. Plan: `docs/build-plan.md`. Claude Code config: `CLAUDE.md`, `.claude/`.

## First run
- Mac: `scripts/bootstrap_mac.sh`
- Kronos (Windows, RTX 4090): `scripts/bootstrap_kronos.ps1`
- Both: `export GITHUB_PAT=...` (or `$env:GITHUB_PAT`), then `claude` in the repo root and accept the project trust prompt.

## Claude Code layout
| Path | Purpose |
|---|---|
| `CLAUDE.md` | Project instructions, machine roles, commands, conventions |
| `.claude/settings.json` | Default model (Opus), permissions, format-on-save hook |
| `.claude/settings.local.json` | Per-machine overrides; copy from the `.mac.example` / `.kronos.example` |
| `.claude/rules/` | Path-scoped rules: history, python, unreal, jsbsim, campaign data |
| `.claude/agents/` | Subagents: flight-model-engineer, ai-designer, terrain-engineer (Opus); historian, art-director (Fable); build-runner (Kronos only) |
| `.claude/skills/` | `/fm-validate`, `/spike-status`, `/build-kronos`, `/design-review`, `/order-of-battle` |
| `.mcp.json` | GitHub (remote) and Context7 (library docs) MCP servers |

## Models
Opus is the session default for implementation; Fable for design via the agents or `/model`.
If a model name is rejected, run `/model` to see what your plan exposes.

## Working across machines
Commit and push from whichever machine you are on; both share the same `.claude/` config.
For driving Kronos from the Mac or phone, use Claude Code's Remote Control on Kronos
(see code.claude.com/docs/en/remote-control) or SSH in and run `claude` there.
Engine binaries never sync; only source, data and config do.

## Unreal editor MCP
UE 5.8 ships Epic's own (experimental) MCP server. On the machine running the editor:
1. Edit > Plugins: enable **Unreal MCP** and **All Toolsets**, restart.
2. Editor console: `ModelContextProtocol.StartServer`
3. Repo root: `claude mcp add --transport http unreal-mcp http://127.0.0.1:8000/mcp`
4. Validate: `/mcp` in Claude Code lists `unreal-mcp`. Rollback: `claude mcp remove unreal-mcp`
