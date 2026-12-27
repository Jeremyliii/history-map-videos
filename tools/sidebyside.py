#!/usr/bin/env python3
"""Check image: a source map warped into the basemap frame with our traced outlines drawn on it, next to a rendered frame.

  sidebyside.py --layer EP/basemap/eastmed.json --geo EP/public/geo/polities.geojson --ids hatti,egypt,... \
      --src sources/raw/ane1200.png --georef sources/derived/ane.georef.json [--src2 ... --georef2 ...] \
      --bbox W S E N --frame rendered.png --out check.jpg
"""
import argparse, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from georef import Poly, merc

Image.MAX_IMAGE_PIXELS = None
ap = argparse.ArgumentParser()
ap.add_argument("--layer", required=True); ap.add_argument("--geo", required=True); ap.add_argument("--ids", required=True)
ap.add_argument("--src", action="append", required=True); ap.add_argument("--georef", action="append", required=True)
ap.add_argument("--title", action="append", default=[])
ap.add_argument("--bbox", nargs=4, type=float, required=True); ap.add_argument("--frame"); ap.add_argument("--out", required=True)
ap.add_argument("--width", type=int, default=1100)
a = ap.parse_args()
w, s, e, n = a.bbox
x0, y0 = merc(w, n); x1, y1 = merc(e, s)
W = a.width; H = int(W * (y1 - y0) / (x1 - x0))
font = ImageFont.truetype("/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc", 26)
feats = {f["properties"]["id"]: f["geometry"] for f in json.load(open(a.geo))["features"]}
ids = a.ids.split(",")
panels = []
for k, (src, gref) in enumerate(zip(a.src, a.georef)):
    g = json.load(open(gref)); T = Poly.from_json(g["transform"])
    sw, sh = g["size"]
    img = Image.open(src).convert("RGB")
    if img.size != (sw, sh): img = img.resize((sw, sh))
    gu, gv = np.meshgrid(np.linspace(0, sw, 60), np.linspace(0, sh, 60))
    mx, my = T(gu.ravel(), gv.ravel())
    inv = Poly(3).fit(mx, my, gu.ravel(), gv.ravel())
    yy, xx = np.mgrid[0:H, 0:W]
    MX = x0 + (xx + 0.5) / W * (x1 - x0); MY = y0 + (yy + 0.5) / H * (y1 - y0)
    U, V = inv(MX.ravel(), MY.ravel())
    arr = np.asarray(img); out = np.full((H * W, 3), 255, np.uint8)
    ok = (U >= 0) & (V >= 0) & (U < sw - 1) & (V < sh - 1)
    out[ok] = arr[V[ok].astype(int), U[ok].astype(int)]
    pim = Image.fromarray(out.reshape(H, W, 3)); d = ImageDraw.Draw(pim)
    def px(c):
        X, Y = merc(c[0], c[1]); return ((X - x0) / (x1 - x0) * W, (Y - y0) / (y1 - y0) * H)
    for i in ids:
        gm = feats[i]
        for poly in ([gm["coordinates"]] if gm["type"] == "Polygon" else gm["coordinates"]):
            for ring in poly:
                d.line([px(c) for c in ring] + [px(ring[0])], fill=(0, 0, 0), width=5)
                d.line([px(c) for c in ring] + [px(ring[0])], fill=(255, 255, 0), width=2)
    t = a.title[k] if k < len(a.title) else src.split("/")[-1]
    d.rectangle([0, 0, W, 40], fill=(0, 0, 0)); d.text((10, 4), t, font=font, fill=(255, 255, 255))
    panels.append(pim)
if a.frame:
    fr = Image.open(a.frame).convert("RGB")
    fr = fr.resize((W, int(fr.height * W / fr.width)))
    d = ImageDraw.Draw(fr); d.rectangle([0, 0, W, 40], fill=(0, 0, 0)); d.text((10, 4), "成片画面（同一时刻）", font=font, fill=(255, 255, 255))
    panels.append(fr)
Ht = max(p.height for p in panels)
sheet = Image.new("RGB", (W * len(panels) + 10 * (len(panels) - 1), Ht), "black")
for i, p in enumerate(panels): sheet.paste(p, (i * (W + 10), 0))
sheet.save(a.out, quality=90)
print(a.out, sheet.size)
