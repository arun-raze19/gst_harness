#!/usr/bin/env bash
# Verify the GST Compliance preset mounts and its guardrails reach the system prompt.
set -euo pipefail
HARNESS_ROOT="$(cd "$(dirname "$0")/../gst-harness" && pwd)"
cd "$HARNESS_ROOT/packages/preset/agent-presets"
cp ../../../../gst-harness-tools/verify-gst-compliance-preset.mts ./verify.tmp.mts
trap 'rm -f ./verify.tmp.mts' EXIT
export PATH="$HOME/.local/node-official/bin:$PATH"
node --import tsx/esm ./verify.tmp.mts
