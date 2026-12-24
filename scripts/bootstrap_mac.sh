#!/usr/bin/env bash
# ABOVE THE LINES: Mac bootstrap. Run once from the repo root.
# Expected: brew tools, Python venv, git LFS, Claude Code, MCP env check.
set -euo pipefail
command -v brew >/dev/null || { echo "Install Homebrew first: https://brew.sh"; exit 1; }
brew install git git-lfs gdal jq node python@3.11 cmake ninja gh
git lfs install
python3.11 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r Tools/requirements.txt
npm install -g @anthropic-ai/claude-code
cp -n .claude/settings.local.json.mac.example .claude/settings.local.json || true
[ -n "${GITHUB_PAT:-}" ] || echo "WARN: export GITHUB_PAT=<token> in your shell for the GitHub MCP server"
cat >> ~/.zshrc <<'ZRC'
ZRC
echo "Optional: install Epic Games Launcher and UE 5.8 (macOS) for vanilla-engine editor work."
echo "Validate: source .venv/bin/activate && pytest Tools -q && claude --version"
echo "Rollback: rm -rf .venv; brew uninstall gdal (others are generic dev tools)"
