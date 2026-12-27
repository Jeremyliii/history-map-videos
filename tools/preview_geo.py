#!/usr/bin/env python3
"""Draw GeoJSON layers over a basemap layer (quick visual check of traced data).

  preview_geo.py LAYER.json OUT.png FILE.geojson[:#rrggbb] ... [--bbox W S E N] [--width 1600] [--labels]
"""
import argparse, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from georef import merc

Image.MAX_IMAGE_PIXELS = None
ap = argparse.ArgumentParser()
ap.add_argument("layer"); ap.add_argument("out"); ap.add_argument("files", nargs="+")
ap.add_argument("--bbox", nargs=4, type=float); ap.add_argument("--width", type=int, default=1600)
ap.add_argument("--labels", action="store_true")
a = ap.parse_args()
meta = json.load(open(a.layer)); b = meta["bounds"]
im = Image.open(a.layer.replace(".json", ".jpg")).convert("RGB")
if a.bbox:
    w, s, e, n = a.bbox
    x0, y0 = merc(w, n); x1, y1 = merc(e, s)
else:
    x0, y0, x1, y1 = b["x0"], b["y0"], b["x1"], b["y1"]
W, H = im.size
crop = im.crop((int((x0 - b["x0"]) / (b["x1"] - b["x0"]) * W), int((y0 - b["y0"]) / (b["y1"] - b["y0"]) * H),
                int((x1 - b["x0"]) / (b["x1"] - b["x0"]) * W), int((y1 - b["y0"]) / (b["y1"] - b["y0"]) * H)))
scale = a.width / crop.width
crop = crop.resize((a.width, int(crop.height * scale)), Image.LANCZOS)
ov = Image.new("RGBA", crop.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
font = ImageFont.truetype("/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc", 18)
def px(c):
    X, Y = merc(c[0], c[1])
    return ((X - x0) / (x1 - x0) * crop.width, (Y - y0) / (y1 - y0) * crop.height)
for spec in a.files:
    path, _, col = spec.partition(":")
    col = col or "#ff0000"
    rgb = tuple(int(col[i:i + 2], 16) for i in (1, 3, 5))
    for f in json.load(open(path))["features"]:
        g = f["geometry"]
        t = g["type"]
        polys = [g["coordinates"]] if t == "Polygon" else g["coordinates"] if t == "MultiPolygon" else []
        for poly in polys:
            for ring in poly:
                d.polygon([px(c) for c in ring], fill=rgb + (70,), outline=rgb + (255,))
        lines = [g["coordinates"]] if t == "LineString" else g["coordinates"] if t == "MultiLineString" else []
        for ln in lines:
            d.line([px(c) for c in ln], fill=rgb + (255,), width=3)
        if t == "Point":
            x, y = px(g["coordinates"]); d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=rgb + (255,))
            if a.labels: d.text((x + 6, y - 10), f["properties"].get("zh") or f["properties"].get("name", ""), font=font, fill=(255, 255, 255, 255), stroke_width=2, stroke_fill=(0, 0, 0, 255))
Image.alpha_composite(crop.convert("RGBA"), ov).convert("RGB").save(a.out)
