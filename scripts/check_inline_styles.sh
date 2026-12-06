#!/usr/bin/env bash
set -euo pipefail

# Usage: scripts/check_inline_styles.sh [FAIL_ON_DETECT]
# Default FAIL_ON_DETECT=1: exits non-zero if inline styles or <style> blocks are found.
FAIL_ON_DETECT=${1:-1}

inline_files=$(grep -R --line-number 'style="' *.html || true)
style_block_files=$(grep -l '<style' *.html || true)
inline_count=0
style_block_count=0

if [ -n "$inline_files" ]; then
  inline_count=$(echo "$inline_files" | wc -l)
fi
if [ -n "$style_block_files" ]; then
  style_block_count=$(echo "$style_block_files" | wc -l)
fi

echo "Found ${inline_count} inline style attributes across HTML files."
echo "Found ${style_block_count} pages with <style> blocks."

if [ "$inline_count" -ne 0 ]; then
  echo
  echo "Top files with inline styles (file:count):"
  echo "$inline_files" | cut -d: -f1 | sort | uniq -c | sort -rn | head -n 50
fi

if [ "$style_block_count" -ne 0 ]; then
  echo
  echo "Pages with <style> blocks:"
  echo "$style_block_files"
fi

if [ "$FAIL_ON_DETECT" -ne 0 ] && { [ "$inline_count" -ne 0 ] || [ "$style_block_count" -ne 0 ]; }; then
  echo
  echo "Detected inline styles or style blocks. To run non-failing, call: scripts/check_inline_styles.sh 0"
  exit 2
fi

exit 0
