Visual regression helper (Puppeteer + pixelmatch)

Setup

1. From the repo root:

```bash
cd tools/visual-regression
npm install
```

Note: Puppeteer will download a Chromium binary during install.

Usage

1) Capture baseline screenshots:

```bash
# from repo root
cd tools/visual-regression
npm run snapshot -- --pages "index.html,partners.html,shop.html" --out ../visual-baseline
```

2) Make your CSS changes (or ensure current site includes `css/*.inline.css` links), then capture after screenshots:

```bash
npm run snapshot -- --pages "index.html,partners.html,shop.html" --out ../visual-after
```

3) Compare images:

```bash
npm run compare -- --base ../visual-baseline --after ../visual-after --out ../visual-diff
```

Outputs

- Baseline images in the `--out` folder (PNG files)
- Diff images written to `--out` for `compare.js` (files ending with `.diff.png`)

Notes

- If your environment restricts downloading Chromium, install Puppeteer with `PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true npm install` and point `PUPPETEER_EXECUTABLE_PATH` to a local Chrome/Chromium binary.
- Adjust `--viewport` when calling `snapshot` to change viewport size, e.g. `--viewport 1366x768`.
