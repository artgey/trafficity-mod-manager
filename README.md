# Trafficity Mod Manager

A lightweight Mod Manager, in-game Mod Loader (`F9`), and desktop companion app for **Trafficity** (Steam App ID `5185750`). Works on **Windows** and **Linux (Steam Proton / Wine)**.

---

## Requirements

- **Trafficity** installed via Steam (`App ID 5185750`).
- **Node.js 18+** installed and available on your system `PATH` ([nodejs.org](https://nodejs.org/)).
- **Windows:** Windows 10/11 (64-bit) — portable release includes the compiled Qt6 desktop app (`bin\trafficity-mod-manager.exe`).
- **Linux:** 64-bit Linux running Trafficity via Steam Proton — portable release includes the desktop app (`bin/trafficity-mod-manager`) and launcher (`launch-app.sh`). *(If building from source instead of using a portable release, Qt6 + CMake are also required; see [`DEVELOPMENT.md`](DEVELOPMENT.md).)*

---

## Quick Start (Players)

### 1. Download & Install
1. **Close Trafficity** if it is currently running.
2. Download the latest portable release from **GitHub Releases**:
   - **Windows:** `trafficity-mod-manager-windows-x64.zip`
   - **Linux:** `trafficity-mod-manager-linux-x64.tar.gz`
3. Extract the archive to any folder you like (for example `C:\Tools\TrafficityModManager` or `~/Applications/trafficity-mod-manager`).
4. Launch the Mod Manager:
   - **Windows:** Double-click `launch-app.bat` (or `bin\trafficity-mod-manager.exe`).
   - **Linux:** Run `chmod +x launch-app.sh && ./launch-app.sh` (or `./bin/trafficity-mod-manager`).

### 2. Patch the Game (First-Time Setup)
1. Confirm your Trafficity installation is detected at the top of the window (and **Health Check** is green).
2. Click **Patch Game**.
   - This backs up the original game archive to `resources/app.asar.bak`, injects the mod loader, and installs the bundled example mods.
3. Click **Open Game** (or launch Trafficity from Steam).
4. Once in-game, press **`F9`** to open the in-game Mod Manager drawer.

> **Important:** Always **close Trafficity** before clicking **Patch Game**. Patching `app.asar` while the game is still running can cause corrupted characters if you reload in-game.

---

## Installing & Managing Mods

### Install Community Mods
1. Open the **Community Registry** tab in the Mod Manager desktop app.
2. Browse verified community mods and click **Install**, or paste a direct `.zip` release URL.
   > **Security note:** Mods execute JavaScript inside Trafficity. Only install mods from the verified Community Registry or from authors you trust.

### Enable, Disable & Reload In-Game (`F9`)
- Press **`F9`** while playing to open the in-game Mod Manager drawer.
- Toggle mods on or off and check for any missing dependencies (highlighted in red).
- Click **Reload Game** in the `F9` drawer to apply changes without restarting Steam.

### Configure Mod Settings (`settings.toml`)
- Mod settings are configured **inside the Mod Manager desktop app** (click **Settings** next to any mod that has a `settings.toml`), or by editing `settings.toml` directly inside that mod's folder.
- *(Note: `settings.toml` is not edited inside the `F9` in-game drawer.)*
- **After saving settings**, reload or restart the game to apply them.

### Updating Trafficity Mod Manager (Opt-In)
- Inside the desktop app, click **Check Updates** (or check **Auto-check updates** to check automatically on startup).
- On portable Windows/Linux releases, clicking **Update Now** downloads the verified release archive, checks its SHA-256, updates the app files without touching your `mods/` folder, and relaunches.
- If a Steam game update ships before the Mod Manager is updated, Trafficity displays a fullscreen **Modloader Version Mismatch** notice with **Close Game** and **Continue Anyway**.

---

## Where Are My Mods & Saves Stored?

Mods and `mods-config.json` live next to your Trafficity saves so Steam updates never wipe them:

- **Windows:** `%APPDATA%\Trafficity\mods\` (usually `C:\Users\<You>\AppData\Roaming\Trafficity\mods\`)
- **Linux (Steam Proton):** `~/.local/share/Steam/steamapps/compatdata/5185750/pfx/drive_c/users/steamuser/AppData/Roaming/Trafficity/mods/`

You can jump straight to this folder anytime using the **Open Mods Folder** button in the desktop app or inside the `F9` drawer.

---

## After a Steam Game Update

Steam updates replace Trafficity's `resources/app.asar`, which temporarily disables the mod loader while **keeping all of your mods and `settings.toml` configs intact**.

To re-enable mods after an update:
1. Close Trafficity.
2. Open **Trafficity Mod Manager**.
3. Click **Patch Game** (this refreshes `app.asar.bak` with the new game version and re-applies the mod loader).
4. Launch Trafficity.

---

## Uninstalling (Return to Vanilla)

1. Close Trafficity.
2. Open **Trafficity Mod Manager** and click **Restore** (reverts `resources/app.asar` from `app.asar.bak`).
   - *Alternative:* In Steam, right-click **Trafficity → Properties → Installed Files → Verify integrity of game files**.
3. *(Optional)* To remove all mods and mod configs, delete the `mods/` folder and `mods-config.json` from the Trafficity AppData directory above, then delete the extracted Mod Manager folder.

---

## Troubleshooting & Reporting Bugs

- **Game installed in a custom Steam library:** Set the `TRAFFICITY_GAME_DIR` environment variable to your Trafficity folder (or pass `--game-dir <path>` via CLI).
- **Garbled / binary symbols after clicking Reload Game:** This happens if `Patch Game` was run while Trafficity was still open. Close Trafficity completely and launch it again.
- **Game won't start or a mod crashes:**
  1. Run **Health Check** in the desktop app to verify hooks, manifests, and dependencies.
  2. Disable recently added mods in the desktop app (or delete their folder from `mods/`).
  3. To restore vanilla immediately, click **Restore** or verify game files in Steam.
- **Reporting a bug:** Attach your session log (`mods/logs/latest.log`) and, if the game crashed, the newest `mods/logs/crash-*.log` file.

---

## Included Example Mods

Bundled in `examples/` and synced automatically when patching (user `settings.toml` edits are preserved):

- **`toolbelt-hotkeys-mod`:** Numbered `1`–`9`/`0` toolbelt slot badges and hotkeys, mouse wheel tool cycling + `Ctrl+Scroll` zoom, `Alt+1`/`2`/`3` speed controls, `Q` delete toggle + `Shift+Del` traffic eraser, context-aware `E` property shift, idle right-click pan, `Shift+Right-Click` rectangle delete, drag-and-drop placement, and Mouse Back/Forward Undo & Redo.
- **`redo-mod`:** Standalone Redo stack (`Ctrl+Y` / `Ctrl+Shift+Z`) with SFX and `"redo"` inter-mod service.
- **`snap-perf-fix-mod`:** Caches road-snap and placement queries to reduce roundabout and road-snapping lag.
- **`measuring-grid-mod`:** Togglable world measuring grid (`Alt+G`) calibrated to road spacing (`3u`) and lane width (`20u`), adjustable density (`[` / `]`), and optional grid snapping (`Alt+S`).
- **`eco-scrubber-mod`:** Custom `"eco-scrubber"` air-purifier tower with 2.5D procedural extrusions, `450u` cyan radius ring, pollution map overlay, clicked building efficiency stats, and configurable settings in `settings.toml`.
- **`trip-taxes-mod`:** Grants city money when vehicles complete round-trip journeys, scaled by trip category (`commercial`, `industrial`, `acrossMap`, `goodsDelivery`) and trip satisfaction, with an optional income HUD.
- **`dev-bridge-mod`** *(opt-in developer mod, disabled by default)*: Live console log streaming, remote JS eval, and stdio MCP server for mod developers.
- **`dev-telemetry-mod`** *(opt-in developer mod, disabled by default)*: Detailed building satisfaction breakdown (`current`, `target`, `velocity`) inside `BuildingViewPanel`.

---

## For Modders & Developers

- **Write & Publish Your Own Mod:** [`MODDING.md`](MODDING.md)
- **Full `TrafficityMods` API Reference:** [`docs/api.html`](docs/api.html) (or click **API Docs** in the desktop app)
- **CLI, Building from Source & Contributing:** [`DEVELOPMENT.md`](DEVELOPMENT.md)
- **Native Game Keybindings:** [`GAME_BINDINGS.md`](GAME_BINDINGS.md)
- **API Roadmap & Internals:** [`ROADMAP.md`](ROADMAP.md) · [`docs/internals/README.md`](docs/internals/README.md)
