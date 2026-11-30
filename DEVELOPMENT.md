# Trafficity Mod Manager — Developer & CLI Guide

This guide is for developers running from a git clone, building the Qt6 desktop app, running tests, or contributing to the modloader itself.

> For end-user installation and usage, see [`README.md`](README.md).
> For writing mods, see [`MODDING.md`](MODDING.md) and [`docs/api.html`](docs/api.html).

---

## Prerequisites (From Source)

- **Node.js 18+** (`node` and `npm` on `PATH`)
- **For the Qt6 Quick desktop UI (`ui/`):** CMake 3.16+, a C++17 compiler, and Qt6 (`Qt6Core`, `Qt6Quick`, `Qt6QuickControls2`, `Qt6Widgets`).
  - *Note:* On Windows from a git clone without a pre-built `.exe`, [`launch-app.bat`](launch-app.bat) opens a CLI menu for patching/restoring/status.

---

## Quick Start (CLI)

```bash
npm install
npm run patch
```

Launch the desktop UI from source:

```bash
./launch-app.sh          # Linux (auto-installs npm deps if missing)
# or:
npm install && npm run app
```

---

## CLI Command Reference

```bash
npm run patch                          # Patch resources/app.asar (refreshes app.asar.bak & syncs examples/)
npm run status                         # Inspect game detection, release, and hook status (JSON)
npm run health                         # Run full environment, ASAR, mod, and dependency health check
npm run restore                        # Revert resources/app.asar from app.asar.bak
npm run new-mod <id>                   # Scaffold a new mod folder (mod.json, mod.js, mod.test.mjs, settings.toml, types.d.ts)
npm run fork-mod <dir-or-id>           # Fork a mod with forkedFrom/lineage traceback metadata
npm run pack-mod <mod-dir>             # Package a mod into <id>.zip and print SHA-256 + registry.json entry
npm run install-mod <id-or-zip-url>    # Install a mod from registry.json or a direct .zip URL
npm run typecheck                      # Run tsc -p jsconfig.json --noEmit (strict checkJs)
npm test                               # Run typecheck plus all unit/integration tests
npm run test:ui                        # Run Qt6 Backend headless self-test
npm run logs                           # Read passive session log (mods/logs/latest.log); add -- --crashes for crash snapshots
npm run check-update                   # Check GitHub Releases for a newer Mod Manager version (JSON)
npm run catalog-modules                # Generate docs/internals/module-catalog.md from Steam app.asar
npm run diff-update                    # Pretty-print & git-diff changed Parcel modules between app.asar.bak and app.asar
npm run dev-console -- --follow        # Stream live console logs from running game (requires dev-bridge-mod enabled)
npm run dev-eval "game.getCameraState()" # Evaluate JS inside the running game (requires dev-bridge-mod enabled)
npm run mcp                            # Start zero-dependency stdio MCP server for agent debugging
node src/patch.mjs --game-dir <path>   # Override auto-detected Steam install directory
```

### Environment Variable Overrides
- `TRAFFICITY_GAME_DIR`: Custom path to the Trafficity installation directory.
- `TRAFFICITY_MODS_DIR`: Custom path to the mods directory.

---

## Per-Mod Unit Testing

Every mod folder can include a zero-dependency `mod.test.mjs` runnable directly inside its folder:

```bash
cd examples/toolbelt-hotkeys-mod
node --test
```

---

## Releasing & CI

- **CI (`.github/workflows/ci.yml`):** Runs `npm run typecheck` and `npm test` on PRs and pushes to `main`.
- **Releases (`.github/workflows/release-mods.yml`):** Tagging a release (`git tag v1.4.4 && git push --tags`) automatically builds portable Windows/Linux packages, zips `examples/*`, and attaches them to the GitHub Release.
- **Internal Architecture & Research:** See [`AGENTS.md`](AGENTS.md), [`ROADMAP.md`](ROADMAP.md), [`GAME_BINDINGS.md`](GAME_BINDINGS.md), and [`docs/internals/README.md`](docs/internals/README.md).
