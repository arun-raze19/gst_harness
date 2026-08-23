#!/usr/bin/env bash
# gst - run gstauto from anywhere, with paths relative to YOUR current directory.
# Usage: ./gst.sh month --data DATA/my-business --out out --as-of 2026-08-31 --fy 2026
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"   # workspace root (script location)
AUTO="$HERE/gst-automation"

# path-taking flags: resolve their (relative) values against the CALLER's cwd
PATH_FLAGS="--data --out --months-dir --twob-dir --file --set-dir --cred"

ARGS=()
while [ $# -gt 0 ]; do
  arg="$1"; shift
  case " $PATH_FLAGS " in
    *" $arg "*)
      val="${1:-}"; shift || true
      if [ -n "$val" ]; then
        case "$val" in
          /*) ;;                     # already absolute
          *)  val="$PWD/$val" ;;     # caller-relative -> absolute
        esac
        ARGS+=("$arg" "$val")
      else
        ARGS+=("$arg")
      fi
      ;;
    *)
      case "$arg" in
        --twob=*) ARGS+=("$arg") ;;          # handled as multi below
        *)        ARGS+=("$arg") ;;
      esac
      ;;
  esac
done

cd "$AUTO"
exec python3 -m gstauto.cli "${ARGS[@]}"
