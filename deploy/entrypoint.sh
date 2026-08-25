#!/bin/sh
# GST HARNESS production entrypoint.
# The app intentionally binds 127.0.0.1 only (RCE guardrail). socat re-exposes
# that loopback bind on the container's eth0 (port 3081) so the published port
# can reach it; the host side publishes onto the host loopback only.
set -eu
socat TCP-LISTEN:3081,bind=0.0.0.0,fork,reuseaddr TCP:127.0.0.1:3080 &
exec node --import tsx/esm apps/cli/src/bin.ts web \
  --host 127.0.0.1 --port 3080 --no-open
