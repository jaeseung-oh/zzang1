#!/usr/bin/env python3
# Firebase Studio gives the workspace user ambient capabilities (CapAmb 0x800000c0:
# setgid, setuid, setfcap). bubblewrap refuses to start while it holds capabilities
# without being setuid ("Unexpected capabilities but not setuid, old file caps config?"),
# which breaks the Codex Linux sandbox. This wrapper only clears the ambient set
# (dropping privileges, never adding any) and then runs the unmodified bubblewrap.
# Installed as ~/.local/bin/bwrap by scripts/ai-collab/install-bwrap.sh.
import ctypes
import os
import sys

PR_CAP_AMBIENT, PR_CAP_AMBIENT_CLEAR_ALL = 47, 4
SELF = os.path.realpath(__file__)


def real_bwrap():
    candidates = [os.path.expanduser("~/.nix-profile/bin/bwrap")]
    candidates += [os.path.join(d, "bwrap") for d in os.environ.get("PATH", "").split(os.pathsep) if d]
    candidates += ["/usr/bin/bwrap"]
    for c in candidates:
        if os.path.isfile(c) and os.access(c, os.X_OK) and os.path.realpath(c) != SELF:
            return c
    return None


libc = ctypes.CDLL(None, use_errno=True)
libc.prctl(PR_CAP_AMBIENT, PR_CAP_AMBIENT_CLEAR_ALL, 0, 0, 0)
target = real_bwrap()
if not target:
    sys.stderr.write("bwrap wrapper: bubblewrap not installed. Run scripts/ai-collab/install-bwrap.sh or add pkgs.bubblewrap to .idx/dev.nix.\n")
    sys.exit(127)
os.execv(target, [target] + sys.argv[1:])
