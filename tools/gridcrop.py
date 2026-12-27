#!/usr/bin/env python3
"""Crop a region of a source map, enlarge it and draw a labelled pixel grid, so points can be read off
by eye while digitising (tracing) a scan.  gridcrop.py IMG x0 y0 x1 y1 OUT [--step 20] [--scale 3]
Optional --geo GEOJSON --gcp GCPJSON overlays already-traced features (projected back to pixels)."""
import argparse, json
from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser()
ap.add_argument("img"); ap.add_argument("x0", type=int); ap.add_argument("y0", type=int)
ap.add_argument("x1", type=int); ap.add_argument("y1", type=int); ap.add_argument("out")
ap.add_argument("--step", type=int, default=20); ap.add_argument("--scale", type=float, default=3)
ap.add_argument("--pts", help="json list of [x,y] or {name:[[x,y],...]} source-pixel points to draw")
a = ap.parse_args()
im = Image.open(a.img).convert("RGB").crop((a.x0, a.y0, a.x1, a.y1))
im = im.resize((int(im.width * a.scale), int(im.height * a.scale)), Image.LANCZOS)
d = ImageDraw.Draw(im, "RGBA")
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 12)
for gx in range((a.x0 // a.step) * a.step, a.x1 + 1, a.step):
    if gx < a.x0: continue
    X = (gx - a.x0) * a.scale
    major = gx % (a.step * 5) == 0
    d.line([(X, 0), (X, im.height)], fill=(255, 0, 255, 150 if major else 70), width=1)
    if major: d.text((X + 2, 2), str(gx), fill=(200, 0, 200, 255), font=font)
for gy in range((a.y0 // a.step) * a.step, a.y1 + 1, a.step):
    if gy < a.y0: continue
    Y = (gy - a.y0) * a.scale
    major = gy % (a.step * 5) == 0
    d.line([(0, Y), (im.width, Y)], fill=(255, 0, 255, 150 if major else 70), width=1)
    if major: d.text((2, Y + 2), str(gy), fill=(200, 0, 200, 255), font=font)
if a.pts:
    pts = json.load(open(a.pts))
    groups = pts if isinstance(pts, dict) else {"": pts}
    for name, ps in groups.items():
        xy = [((x - a.x0) * a.scale, (y - a.y0) * a.scale) for x, y in ps]
        if len(xy) > 1: d.line(xy, fill=(255, 0, 0, 220), width=2)
        for X, Y in xy: d.ellipse([X - 3, Y - 3, X + 3, Y + 3], outline=(255, 0, 0, 255), width=2)
im.save(a.out)
