#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const PNG = require('pngjs').PNG;
const pixelmatch = require('pixelmatch');

function parseArg(name) {
  const idx = process.argv.indexOf(name);
  if (idx === -1) return null;
  return process.argv[idx+1];
}

const baseDir = parseArg('--base') || 'baseline';
const afterDir = parseArg('--after') || 'after';
const outDir = parseArg('--out') || 'diff';
fs.mkdirSync(outDir, { recursive: true });

const files = fs.readdirSync(baseDir).filter(f => f.endsWith('.png'));
for (const file of files) {
  const basePath = path.join(baseDir, file);
  const afterPath = path.join(afterDir, file);
  if (!fs.existsSync(afterPath)) {
    console.warn('Missing after image for', file);
    continue;
  }
  const img1 = PNG.sync.read(fs.readFileSync(basePath));
  const img2 = PNG.sync.read(fs.readFileSync(afterPath));
  if (img1.width !== img2.width || img1.height !== img2.height) {
    console.warn('Size mismatch for', file);
    continue;
  }
  const { width, height } = img1;
  const diff = new PNG({ width, height });
  const numDiff = pixelmatch(img1.data, img2.data, diff.data, width, height, { threshold: 0.12 });
  const outPath = path.join(outDir, file.replace('.png', '.diff.png'));
  fs.writeFileSync(outPath, PNG.sync.write(diff));
  console.log(`Compared ${file}: ${numDiff} pixels differ -> ${outPath}`);
}
