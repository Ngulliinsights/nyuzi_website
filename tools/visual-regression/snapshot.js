#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

function parseArg(name) {
  const idx = process.argv.indexOf(name);
  if (idx === -1) return null;
  return process.argv[idx+1];
}

const pagesArg = parseArg('--pages') || 'index.html,partners.html,shop.html';
const outDir = parseArg('--out') || 'baseline';
const viewportArg = parseArg('--viewport') || '1280x900';
const [vw, vh] = viewportArg.split('x').map(n => parseInt(n,10) || 1280);
const pages = pagesArg.split(',').map(s => s.trim()).filter(Boolean);

(async () => {
  const puppeteer = require('puppeteer');
  const browser = await puppeteer.launch({args: ['--no-sandbox','--disable-setuid-sandbox']});
  const page = await browser.newPage();
  await page.setViewport({width: vw, height: vh});
  fs.mkdirSync(outDir, { recursive: true });

  for (const p of pages) {
    const full = path.resolve(process.cwd(), p);
    if (!fs.existsSync(full)) {
      console.warn('Page not found, skipping:', p);
      continue;
    }
    const url = 'file://' + full;
    console.log('Loading', url);
    await page.goto(url, { waitUntil: 'networkidle0' });
    const name = path.basename(p, path.extname(p));
    const outPath = path.join(outDir, `${name}.png`);
    await page.screenshot({ path: outPath, fullPage: true });
    console.log('Saved', outPath);
  }

  await browser.close();
})();
