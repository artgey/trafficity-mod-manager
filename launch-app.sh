#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# GUI file managers launch scripts in a non-interactive shell with a minimal PATH.
# Probe common Node.js / version-manager paths so double-clicking works reliably.
add_path_if_dir() {
    if [ -d "$1" ] && [[ ":$PATH:" != *":$1:"* ]]; then
        export PATH="$1:$PATH"
    fi
}

add_path_if_dir "/usr/local/bin"
add_path_if_dir "$HOME/.local/bin"
add_path_if_dir "$HOME/.volta/bin"
add_path_if_dir "$HOME/.local/share/mise/shims"
add_path_if_dir "$HOME/.asdf/shims"
add_path_if_dir "$HOME/.local/share/fnm/aliases/default/bin"
add_path_if_dir "$HOME/.fnm/aliases/default/bin"

if ! command -v node >/dev/null 2>&1; then
    for fnm_bin in "$HOME/.local/share/fnm/fnm" "$HOME/.fnm/fnm" "$(command -v fnm 2>/dev/null || true)"; do
        if [ -n "$fnm_bin" ] && [ -x "$fnm_bin" ]; then
            eval "$("$fnm_bin" env --shell bash 2>/dev/null)" || true
            break
        fi
    done
fi

if ! command -v node >/dev/null 2>&1 && [ -d "$HOME/.nvm/versions/node" ]; then
    latest_nvm="$(ls -1d "$HOME/.nvm/versions/node"/*/bin 2>/dev/null | sort -V | tail -n 1 || true)"
    [ -n "$latest_nvm" ] && add_path_if_dir "$latest_nvm"
fi

show_error() {
    local msg="$1"
    echo "[Trafficity Mod Manager] $msg" >&2
    if [ ! -t 2 ]; then
        if command -v kdialog >/dev/null 2>&1; then
            kdialog --title "Trafficity Mod Manager" --error "$msg" || true
        elif command -v zenity >/dev/null 2>&1; then
            zenity --error --title="Trafficity Mod Manager" --text="$msg" || true
        elif command -v notify-send >/dev/null 2>&1; then
            notify-send -u critical "Trafficity Mod Manager" "$msg" || true
        fi
    fi
}

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
    show_error "Node.js (and npm) are required for patching and mod management. Install Node.js 18+ from https://nodejs.org/ or your package manager."
    exit 1
fi

if [ ! -d "$SCRIPT_DIR/node_modules" ]; then
    echo "[Trafficity Mod Manager] Installing Node dependencies..."
    npm install
fi

APP_BIN="$SCRIPT_DIR/bin/trafficity-mod-manager"
if [ ! -x "$APP_BIN" ]; then
    if ! command -v qmake6 >/dev/null 2>&1; then
        show_error "Desktop UI binary not found and qmake6 is not installed. Install Qt6 build packages or use CLI: npm run patch | npm run health | npm run status."
        exit 1
    fi
    echo "[Trafficity Mod Manager] Building Qt6 Quick desktop UI..."
    npm run build:ui
fi

exec "$APP_BIN" "$@"
