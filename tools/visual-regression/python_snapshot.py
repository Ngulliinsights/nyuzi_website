#!/usr/bin/env python
import argparse
import os
import pathlib
import time
from selenium import webdriver
from selenium.webdriver.chrome.service import Service
from webdriver_manager.chrome import ChromeDriverManager

BROWSER_PATHS = {
    'chrome': [
        r'C:\Program Files\Google\Chrome\Application\chrome.exe',
        r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
    ],
    'edge': [
        r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
        r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    ],
}


def find_browser(browser):
    for candidate in BROWSER_PATHS.get(browser, []):
        if os.path.isfile(candidate):
            return candidate
    return None


def parse_pages(value):
    return [p.strip() for p in value.split(',') if p.strip()]


def main():
    parser = argparse.ArgumentParser(description='Capture full-page screenshots of local HTML pages.')
    parser.add_argument('--pages', default='index.html,partners.html,shop.html', help='Comma-separated list of HTML pages')
    parser.add_argument('--out', default='baseline', help='Output directory for screenshots')
    parser.add_argument('--viewport', default='1280x900', help='Viewport width x height')
    parser.add_argument('--browser', default='chrome', choices=['chrome', 'edge'], help='Browser to use for rendering')
    args = parser.parse_args()

    pages = parse_pages(args.pages)
    out_dir = pathlib.Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    width, height = [int(v) for v in args.viewport.split('x')]

    binary = find_browser(args.browser)
    if binary is None:
        raise SystemExit(f'Browser binary not found for {args.browser}. Expected one of {BROWSER_PATHS[args.browser]}')

    options = webdriver.ChromeOptions()
    options.binary_location = binary
    options.add_argument('--headless=new')
    options.add_argument(f'--window-size={width},{height}')
    options.add_argument('--disable-gpu')
    options.add_argument('--no-sandbox')
    options.add_argument('--disable-dev-shm-usage')

    driver = webdriver.Chrome(service=Service(ChromeDriverManager().install()), options=options)

    try:
        for page in pages:
            page_path = pathlib.Path(page)
            if not page_path.exists():
                print(f'SKIP: page not found: {page}')
                continue
            url = f'file:///{page_path.resolve().as_posix()}'
            print('Loading', url)
            driver.get(url)
            time.sleep(1)
            full_height = driver.execute_script(
                'return Math.max(document.body.scrollHeight, document.documentElement.scrollHeight, '
                'document.body.offsetHeight, document.documentElement.offsetHeight, '
                'document.documentElement.clientHeight);'
            )
            driver.set_window_size(width, full_height)
            time.sleep(0.5)
            out_path = out_dir / f'{page_path.stem}.png'
            driver.save_screenshot(str(out_path))
            print('Saved', out_path)
    finally:
        driver.quit()


if __name__ == '__main__':
    main()
