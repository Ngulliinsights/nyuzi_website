#!/usr/bin/env bash
set -euo pipefail

# Usage: scripts/insert_inline_css_links.sh [apply|preview]
# Default: preview (don't modify files)
MODE=${1:-preview}

for f in *.html; do
  if grep -qi '<style' "$f"; then
    out_css="css/${f%.html}.inline.css"
    if [ ! -f "$out_css" ]; then
      echo "MISSING CSS FILE: $out_css for $f"
      continue
    fi
    if grep -qi "href=\"$out_css\"" "$f"; then
      echo "ALREADY LINKED: $f"
      continue
    fi

    lineno=$(grep -n -m1 '<style' "$f" | cut -d: -f1)
    start=$((lineno-4))
    if [ $start -lt 1 ]; then start=1; fi
    end=$((lineno+4))

    echo "=== $f (insert before line $lineno) ==="
    sed -n "${start},${end}p" "$f" || true
    echo "+++ INSERT >>>" 
    echo "<link rel=\"stylesheet\" href=\"$out_css\">"
    echo "<<< END INSERT +++"

    if [ "$MODE" = "apply" ]; then
      awk -v n="$lineno" -v l="<link rel=\"stylesheet\" href=\"$out_css\">" 'NR==n{print l} {print}' "$f" > "$f.tmp" && mv "$f.tmp" "$f"
      echo "APPLIED: $f"
    fi
  else
    echo "NO STYLE BLOCK: $f - skipping"
  fi
done
