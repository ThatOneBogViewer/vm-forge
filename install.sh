#!/usr/bin/env bash
# VM Forge one-line installer (Linux)
#
#   curl -fsSL https://raw.githubusercontent.com/ThatOneBogViewer/vm-forge/master/install.sh | bash
#
# Detects the distro and installs the matching artifact:
#   Debian / Ubuntu / Mint / Pop!_OS  -> .deb via apt
#   Fedora / Arch / everything else   -> .AppImage into ~/.local/bin
#
# Override version:  VMFORGE_VERSION=v1.0.0 curl ... | bash

set -euo pipefail

REPO="ThatOneBogViewer/vm-forge"
TAG="${VMFORGE_VERSION:-v1.0.0}"
API="https://api.github.com/repos/${REPO}/releases/tags/${TAG}"

if [ -t 1 ]; then
  C_RESET=$'\033[0m'; C_BOLD=$'\033[1m'; C_DIM=$'\033[2m'
  C_CYAN=$'\033[36m'; C_GREEN=$'\033[32m'; C_YELLOW=$'\033[33m'; C_RED=$'\033[31m'
else
  C_RESET=""; C_BOLD=""; C_DIM=""; C_CYAN=""; C_GREEN=""; C_YELLOW=""; C_RED=""
fi

info() { printf '%s * %s%s\n' "$C_CYAN" "$1" "$C_RESET"; }
ok()   { printf '%s  OK  %s%s\n' "$C_GREEN" "$1" "$C_RESET"; }
warn() { printf '%s  !   %s%s\n' "$C_YELLOW" "$1" "$C_RESET" >&2; }
die()  { printf '%s ERROR %s%s\n' "$C_RED" "$1" "$C_RESET" >&2; exit 1; }

command -v curl >/dev/null 2>&1 || die "curl is required but not installed."
command -v mktemp >/dev/null 2>&1 || die "mktemp is required but not installed."

printf '%s\n' "${C_BOLD}VM Forge installer${C_RESET} ${C_DIM}(${TAG})${C_RESET}"

# --- Detect platform -------------------------------------------------------
OS_ID="unknown"; OS_LIKE=""
if [ -f /etc/os-release ]; then
  # shellcheck disable=SC1091
  . /etc/os-release
  OS_ID="${ID:-unknown}"
  OS_LIKE="${ID_LIKE:-}"
fi
OS_ALL="${OS_ID} ${OS_LIKE}"

ARCH="$(uname -m)"
case "$ARCH" in
  x86_64|amd64) ;;
  *) die "Unsupported architecture '${ARCH}'. Only x86_64/amd64 artifacts are published." ;;
esac
info "Detected: ${OS_ID} (${ARCH})"

# --- Fetch release metadata ------------------------------------------------
META="$(curl -fsSL -H 'User-Agent: vm-forge-installer' "$API")" \
  || die "Release ${TAG} not found or GitHub is unreachable."

asset_url() {
  # Find the download URL by asset extension without requiring jq.
  printf '%s' "$META" \
    | tr ',' '\n' \
    | grep -i '"browser_download_url"' \
    | grep -F -i -- "$1" \
    | head -n 1 \
    | sed -E 's/.*"browser_download_url"[[:space:]]*:[[:space:]]*"([^"]+)".*/\1/'
}

download() {
  local url="$1" dest="$2"
  info "Downloading $(basename "$url") ..."
  curl -fL --retry 3 -H 'User-Agent: vm-forge-installer' "$url" -o "$dest" \
    || die "Download failed: $url"
}

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# --- Debian family: native .deb -------------------------------------------
case "$OS_ALL" in
  *debian*)
    DEB_URL="$(asset_url '.deb')"
    [ -n "$DEB_URL" ] || die "No .deb asset in ${TAG} yet. GitHub Actions may still be building it."
    command -v apt-get >/dev/null 2>&1 || die "apt-get not found; this distro needs the AppImage instead."
    download "$DEB_URL" "$TMP/vm-forge.deb"

    if [ "$(id -u)" -eq 0 ]; then
      SUDO=""
    elif command -v sudo >/dev/null 2>&1; then
      SUDO="sudo"
    else
      die "Root privileges required. Run with sudo or install sudo."
    fi
    info "Installing .deb package ..."
    # shellcheck disable=SC2086
    $SUDO apt-get install -y "$TMP/vm-forge.deb" \
      || die "apt-get install failed. Check the output above."
    ok "VM Forge installed. Launch it from your application menu or with: vm-forge"
    ;;

  # --- Fedora, Arch and all other distros: AppImage -----------------------
  *)
    APP_URL="$(asset_url '.AppImage')"
    [ -n "$APP_URL" ] || die "No .AppImage asset in ${TAG} yet. GitHub Actions may still be building it."
    download "$APP_URL" "$TMP/vm-forge.AppImage"
    chmod +x "$TMP/vm-forge.AppImage"

    BIN_DIR="${XDG_BIN_HOME:-$HOME/.local/bin}"
    mkdir -p "$BIN_DIR"
    mv "$TMP/vm-forge.AppImage" "$BIN_DIR/vm-forge"

    # Desktop entry so it shows up in GNOME/KDE/XFCE menus.
    APPS_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
    mkdir -p "$APPS_DIR"
    cat > "$APPS_DIR/vm-forge.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=VM Forge
Comment=QEMU/KVM virtual machine manager with GPU passthrough
Exec="$BIN_DIR/vm-forge"
Terminal=false
Categories=System;Emulator;
EOF
    chmod +x "$APPS_DIR/vm-forge.desktop"
    update-desktop-database "$APPS_DIR" >/dev/null 2>&1 || true

    if ! ldconfig -p 2>/dev/null | grep -q 'libfuse.so.2'; then
      warn "FUSE2 not detected. Install it: Fedora 'sudo dnf install fuse' / Arch 'sudo pacman -S fuse2'"
      warn "Without FUSE2, run: $BIN_DIR/vm-forge --appimage-extract-and-run"
    fi

    ok "VM Forge installed to: $BIN_DIR/vm-forge"
    case ":$PATH:" in
      *":$BIN_DIR:"*) ;;
      *) warn "$BIN_DIR is not in your PATH. Add: export PATH=\"\$HOME/.local/bin:\$PATH\"" ;;
    esac
    ;;
esac

printf '%s\n' "${C_DIM}Done.${C_RESET}"
