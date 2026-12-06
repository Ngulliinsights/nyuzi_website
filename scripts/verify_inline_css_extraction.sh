#!/usr/bin/env bash
set -euo pipefail

# Verify that for each HTML file containing a <style> block we have generated css/<page>.inline.css
missing=0
for f in *.html; do
  if grep -qi '<style' "$f"; then
    out="css/${f%.html}.inline.css"
    if [ ! -f "$out" ]; then
      echo "MISSING_INLINE_CSS_FOR: $f -> expected $out"
      missing=1
    else
      size=$(wc -c < "$out" || true)
      echo "$out: ${size} bytes"
    fi

    if ! grep -qiE "rel=[\"']stylesheet[\"'][^>]*href=[\"']${out}[\"']|href=[\"']${out}[\"'][^>]*rel=[\"']stylesheet[\"']" "$f"; then
      echo "MISSING_INLINE_LINK_IN_HTML: $f -> expected <link rel=\"stylesheet\" href=\"$out\">"
      missing=1
    fi
  fi
done

if [ "$missing" -ne 0 ]; then
  exit 1
fi
exit 0
