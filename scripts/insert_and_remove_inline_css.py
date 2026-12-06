#!/usr/bin/env python3
"""
Insert CSS links before <style> blocks and optionally remove the original blocks.
Usage: python scripts/insert_and_remove_inline_css.py [--pages page1.html,page2.html] [--remove]
"""

import argparse
import re
from pathlib import Path


def insert_css_link(html_file, css_file):
    """Insert <link> tag before the first <style> block."""
    html_path = Path(html_file)
    
    with open(html_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Check if link already exists
    css_name = css_file.split('/')[-1]
    if f'href="css/{Path(css_name).name}"' in content:
        return False, "Link already exists"
    
    # Find the first <style> tag and insert link before it
    style_pattern = r'(\s+)<style'
    match = re.search(style_pattern, content)
    
    if not match:
        return False, "No <style> tag found"
    
    indent = match.group(1)
    link_tag = f'{indent}<link rel="stylesheet" href="{css_file}">\n'
    
    content = content[:match.start()] + link_tag + content[match.start():]
    
    with open(html_path, 'w', encoding='utf-8') as f:
        f.write(content)
    
    return True, "Link inserted"


def remove_style_blocks(html_file):
    """Remove all <style>...</style> blocks from HTML."""
    html_path = Path(html_file)
    
    with open(html_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Remove all <style>...</style> blocks
    original_len = len(content)
    style_pattern = r'\s*<style[^>]*>.*?</style>\s*'
    content = re.sub(style_pattern, '\n', content, flags=re.DOTALL)
    
    removed_chars = original_len - len(content)
    
    with open(html_path, 'w', encoding='utf-8') as f:
        f.write(content)
    
    return removed_chars > 0, f"Removed {removed_chars} characters"


def get_html_files(pages=None):
    """Get list of HTML files to process."""
    if pages:
        return pages.split(',')
    else:
        # Find all HTML files in root directory
        html_files = list(Path('.').glob('*.html'))
        return [f.name for f in html_files if f.name not in ['NAVIGATION_ENHANCEMENTS.html']]


def main():
    parser = argparse.ArgumentParser(description='Insert CSS links and optionally remove <style> blocks')
    parser.add_argument('--pages', default='', help='Comma-separated list of HTML files to process')
    parser.add_argument('--remove', action='store_true', help='Also remove original <style> blocks')
    args = parser.parse_args()
    
    html_files = get_html_files(args.pages)
    
    for html_file in html_files:
        html_path = Path(html_file)
        
        if not html_path.exists():
            print(f'SKIP {html_file}: file not found')
            continue
        
        # Try to insert link
        success, msg = insert_css_link(html_file, f'css/{html_path.stem}.inline.css')
        
        if success:
            print(f'LINK {html_file}: {msg}')
            
            if args.remove:
                success, msg = remove_style_blocks(html_file)
                if success:
                    print(f'REMOVE {html_file}: {msg}')
                else:
                    print(f'SKIP REMOVE {html_file}: {msg}')
        else:
            print(f'SKIP LINK {html_file}: {msg}')


if __name__ == '__main__':
    main()
