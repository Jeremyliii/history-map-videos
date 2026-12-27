#!/usr/bin/env python3
"""Rasterise only the shapes of one fill colour of an SVG map (everything else hidden), at a given width.

  svg_layer.py SVG COLOR WIDTH OUT.png [TAG]

COLOR as written in the SVG (#f57900, #06c ...). TAG optionally restricts to one element type (e.g. circle).
Output: magenta (#ff00ff)-on-transparent mask of those shapes (opacity forced to 1), for vectorize.py."""
import re, subprocess, sys, tempfile

svg, color, width, out = sys.argv[1], sys.argv[2].lower(), sys.argv[3], sys.argv[4]
only = sys.argv[5] if len(sys.argv) > 5 else None
pat = re.compile(r'fill(:\s*|=")' + re.escape(color) + r'(?![0-9a-fA-F])', re.I)


def hide(tag):
    # a style="display:inline" would override a display attribute, so put it into the style
    if re.search(r'\bstyle="', tag):
        tag = re.sub(r'display:[a-z]+;?', '', tag)
        return re.sub(r'\bstyle="', 'style="display:none;', tag, count=1)
    return tag[:-2] + ' display="none"/>' if tag.endswith('/>') else tag[:-1] + ' display="none">'


def fix(m):
    tag = m.group(0)
    if only and m.group(1) != only:
        return hide(tag)
    if pat.search(tag):
        tag = re.sub(r'(?<![-a-z])opacity:[0-9.]+', 'opacity:1', tag)
        tag = re.sub(r'fill:#[0-9a-fA-F]{3,6}\b', 'fill:#ff00ff', tag)
        tag = re.sub(r'filter:url\([^)]*\);?', '', tag)
        tag = re.sub(r'filter="[^"]*"', '', tag)
        return re.sub(r'stroke:[^;"]+', 'stroke:none', tag)
    return hide(tag)


s = open(svg).read()
s = re.sub(r'<(path|rect|circle|ellipse|polygon|polyline|text|use|image)\b[^>]*?/?>', fix, s, flags=re.S)
with tempfile.NamedTemporaryFile('w', suffix='.svg', delete=False) as f:
    f.write(s)
subprocess.run(['rsvg-convert', '-w', width, f.name, '-o', out], check=True)
