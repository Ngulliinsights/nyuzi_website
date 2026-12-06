Troubleshooting visual-regression tooling

- Minimum Node: install Node >= 14 (LTS) before running `npm install`. Older Node versions (e.g. Node 11) may fail when installing recent Puppeteer builds.
- If `npm install` fails or you cannot upgrade Node, run the tooling inside Docker:

```bash
# from repo root
docker run --rm -v "$PWD":/work -w /work node:18-bullseye bash -lc "cd tools/visual-regression && npm install && npm run snapshot -- --pages \"index.html,partners.html,shop.html\" --out ../visual-baseline"
```

- If Chromium download is blocked, set `PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true` and set `PUPPETEER_EXECUTABLE_PATH` to a local Chrome binary.

Notes

- If your CI already provides a browser image or Playwright fixture, prefer running the tests there and storing baseline images as artifacts.
