#!/usr/bin/env bash
# Vercel "Ignored Build Step" (vercel.json → ignoreCommand). Exit 0 = skip the build, exit 1 = build.
# Git-triggered builds only for the preview branch (→ permanent preview URL) and the copy-sync PR branches.
# Never main/production or other branches: Production keeps its manual release procedure.
ref="${VERCEL_GIT_COMMIT_REF:-}"
if [ -z "$ref" ]; then echo "CLI deploy: build"; exit 1; fi
case "$ref" in
  preview/rainmakers|copy-sync/*) echo "branch $ref: build"; exit 1 ;;
  *) echo "branch $ref: skipped (only preview/rainmakers and copy-sync/* build automatically)"; exit 0 ;;
esac
