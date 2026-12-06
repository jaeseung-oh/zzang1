#!/bin/sh
# Restores the Codex sandbox prerequisites in this Firebase Studio workspace.
# Safe to rerun. Needs no root: installs bubblewrap into the user Nix profile and
# the capability-dropping wrapper into ~/.local/bin (first on PATH).
set -eu
here=$(cd "$(dirname "$0")" && pwd)
if [ ! -x "$HOME/.nix-profile/bin/bwrap" ] && ! command -v bwrap >/dev/null 2>&1; then
  nix-env -iA nixpkgs.bubblewrap
fi
mkdir -p "$HOME/.local/bin"
install -m 755 "$here/bwrap-wrapper.py" "$HOME/.local/bin/bwrap"
"$HOME/.local/bin/bwrap" --ro-bind / / --dev /dev --proc /proc --unshare-user --unshare-pid -- true
echo "bubblewrap OK: $(command -v bwrap)"
