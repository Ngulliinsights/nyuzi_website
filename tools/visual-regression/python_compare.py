#!/usr/bin/env python
import argparse
import os
from pathlib import Path
from PIL import Image, ImageChops


def parse_pages(value):
    return [p.strip() for p in value.split(',') if p.strip()]


def diff_image(img1, img2):
    diff = ImageChops.difference(img1, img2)
    if diff.mode != 'RGBA':
        diff = diff.convert('RGBA')
    width, height = diff.size
    mask = diff.convert('L').point(lambda x: 255 if x else 0)
    red = Image.new('RGBA', diff.size, (255, 0, 0, 128))
    overlay = Image.new('RGBA', diff.size)
    overlay.paste(img2.convert('RGBA'), (0, 0))
    overlay.paste(red, (0, 0), mask)
    return diff, overlay, sum(1 for pixel in mask.getdata() if pixel != 0)


def main():
    parser = argparse.ArgumentParser(description='Compare baseline and after screenshots.')
    parser.add_argument('--base', default='baseline', help='Baseline screenshot directory')
    parser.add_argument('--after', default='after', help='After screenshot directory')
    parser.add_argument('--out', default='diff', help='Output directory for diff images')
    parser.add_argument('--pages', default='', help='Comma-separated list of page names (without extension)')
    args = parser.parse_args()

    base_dir = Path(args.base)
    after_dir = Path(args.after)
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    if args.pages:
        pages = parse_pages(args.pages)
    else:
        pages = [p.stem for p in base_dir.glob('*.png')]

    for page in pages:
        base_file = base_dir / f'{page}.png'
        after_file = after_dir / f'{page}.png'
        if not base_file.exists() or not after_file.exists():
            print(f'SKIP missing pair: {page}')
            continue

        img1 = Image.open(base_file).convert('RGBA')
        img2 = Image.open(after_file).convert('RGBA')

        if img1.size != img2.size:
            print(f'SIZE MISMATCH {page}: base={img1.size} after={img2.size}')
            continue

        diff, overlay, count = diff_image(img1, img2)
        diff_path = out_dir / f'{page}.diff.png'
        overlay.save(diff_path)
        print(f'Compared {page}: {count} differing pixels -> {diff_path}')


if __name__ == '__main__':
    main()
