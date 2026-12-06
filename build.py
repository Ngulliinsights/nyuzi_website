#!/usr/bin/env python3
"""Rebuild shared header/footer into every page.

Edit partials/header.html or partials/footer.html, then run:  python3 build.py
Every page marks the shared blocks with <!-- nz:header --> ... <!-- /nz:header -->
and <!-- nz:footer --> ... <!-- /nz:footer -->; this script rewrites what is between them.
"""
import pathlib, re
root = pathlib.Path(__file__).parent
parts = {k: (root / 'partials' / f'{k}.html').read_text(encoding='utf-8').strip() for k in ('header', 'footer')}
n = 0
for page in sorted(root.glob('*.html')):
    s = page.read_text(encoding='utf-8'); t = s
    for k, html in parts.items():
        t = re.sub(rf'<!-- nz:{k} -->.*?<!-- /nz:{k} -->', lambda m: f'<!-- nz:{k} -->\n{html}\n<!-- /nz:{k} -->', t, flags=re.S)
    if t != s: page.write_text(t, encoding='utf-8'); n += 1
print(f'Updated {n} page(s).')
