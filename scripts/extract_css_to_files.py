#!/usr/bin/env python3
"""
Extract <style> blocks from HTML files and save to separate CSS files.
Usage: python scripts/extract_css_to_files.py [--pages page1.html,page2.html]
"""

import argparse
import re
from pathlib import Path


def extract_style_blocks(html_file):
    """Extract all <style>...</style> blocks from an HTML file."""
    with open(html_file, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Find all <style> blocks with content
    style_pattern = r'<style[^>]*>(.*?)</style>'
    matches = re.findall(style_pattern, content, re.DOTALL)
    
    if not matches:
        return None
    
    # Combine all style blocks
    combined_css = '\n'.join(matches)
    
    return combined_css.strip()


def save_inline_css(html_file, css_content):
    """Save CSS content to a corresponding .inline.css file."""
    html_path = Path(html_file)
    css_path = html_path.parent / 'css' / f'{html_path.stem}.inline.css'
    
    css_path.parent.mkdir(parents=True, exist_ok=True)
    
    with open(css_path, 'w', encoding='utf-8') as f:
        f.write(css_content)
    
    return css_path


def get_html_files(pages=None):
    """Get list of HTML files to process."""
    if pages:
        return pages.split(',')
    else:
        # Find all HTML files in root directory
        html_files = list(Path('.').glob('*.html'))
        return [f.name for f in html_files if f.name not in ['NAVIGATION_ENHANCEMENTS.html']]


def main():
    parser = argparse.ArgumentParser(description='Extract CSS from HTML <style> blocks')
    parser.add_argument('--pages', default='', help='Comma-separated list of HTML files to process')
    args = parser.parse_args()
    
    html_files = get_html_files(args.pages)
    
    for html_file in html_files:
        html_path = Path(html_file)
        
        if not html_path.exists():
            print(f'SKIP {html_file}: file not found')
            continue
        
        css_content = extract_style_blocks(html_file)
        
        if not css_content:
            print(f'SKIP {html_file}: no <style> blocks found')
            continue
        
        css_path = save_inline_css(html_file, css_content)
        size_kb = len(css_content) / 1024
        print(f'OK {html_file}: extracted {size_kb:.1f} KB -> {css_path}')


if __name__ == '__main__':
    main()
