#!/usr/bin/env bash
set -euo pipefail

# List unique inline style attribute values and counts across HTML files
# Example: scripts/list_unique_inline_styles.sh | head -n 50

grep -o 'style="[^"]*"' *.html 2>/dev/null | sed 's/^style="//; s/"$//' | sort | uniq -c | sort -rn
