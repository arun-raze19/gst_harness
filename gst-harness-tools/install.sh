#!/usr/bin/env bash
# Install (or refresh) the GST Compliance agent preset and the
# gst-india-compliance skill into the harness home (~/.gsth), then
# verify the preset mounts with its guardrails reaching the system prompt.
#
# Idempotent: safe to re-run after editing the canonical copies in
# gst-harness-tools/. The running web server picks presets and skills up
# live (no restart needed).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
GSTDH="${GSTH_HOME:-$HOME/.gsth}"

PRESET_DST="$GSTDH/.agent-presets/gst-compliance"
SKILL_DST="$GSTDH/skills/gst-india-compliance"

mkdir -p "$PRESET_DST" "$SKILL_DST"
cp "$HERE/agent-presets/gst-compliance/agent.cordis.yml" "$PRESET_DST/"
cp "$HERE/agent-presets/gst-compliance/preset.yml" "$PRESET_DST/"
cp "$HERE/skills/gst-india-compliance/SKILL.md" "$SKILL_DST/"
cp "$HERE/skills/gst-india-compliance/PORTAL-GUIDE.md" "$SKILL_DST/"
echo "installed preset -> $PRESET_DST"
echo "installed skill  -> $SKILL_DST"

if [ ! -f "$GSTDH/cordis.patch.yml" ]; then
  cp "$HERE/home-patch.cordis.patch.yml" "$GSTDH/cordis.patch.yml"
  echo "installed home patch -> $GSTDH/cordis.patch.yml (default preset: gst-compliance; restart gsth web to apply)"
fi

if [ -d "$HERE/../gst-harness" ]; then
  echo "--- verifying mount (clean process) ---"
  "$HERE/verify-preset.sh"
else
  echo "(gst-harness repo not found beside this directory; skipping mount verification)"
fi
