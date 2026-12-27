#!/usr/bin/env python3
"""Pre-render a terrain basemap layer (Web Mercator) from AWS Terrain Tiles (Terrarium, free, no key).

  .venv/bin/python tools/basemap.py --name aegean --bbox 19 34 36 42.6 --zoom 9 --out episodes/ep01/basemap

Writes <name>.jpg (hillshade + hypsometric tint + bathymetry + Natural Earth rivers/lakes) and <name>.json
with the layer's Web-Mercator bounds so the renderer can place it. Tiles are cached in data/terrarium/.
Data: Mapzen/AWS Terrain Tiles (SRTM, GMTED, ETOPO1 ...; see https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
"""
import argparse, io, json, math, os, sys, concurrent.futures as cf
from pathlib import Path
import numpy as np
import requests
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "data" / "terrarium"
URL = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"


def lonlat_to_merc(lon, lat):
    """Normalised Web Mercator: x,y in [0,1], y down."""
    x = (lon + 180.0) / 360.0
    s = math.sin(math.radians(lat))
    y = 0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)
    return x, y


def fetch(z, x, y):
    p = CACHE / str(z) / str(x) / f"{y}.png"
    if not p.exists():
        p.parent.mkdir(parents=True, exist_ok=True)
        for _ in range(4):
            r = requests.get(URL.format(z=z, x=x, y=y), timeout=60)
            if r.status_code == 200:
                p.write_bytes(r.content)
                break
        else:
            raise RuntimeError(f"tile {z}/{x}/{y}: {r.status_code}")
    a = np.asarray(Image.open(p).convert("RGB"), dtype=np.float32)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def mosaic(bbox, z):
    w, s, e, n = bbox
    x0, y0 = lonlat_to_merc(w, n)
    x1, y1 = lonlat_to_merc(e, s)
    N = 2 ** z
    tx0, ty0, tx1, ty1 = int(x0 * N), int(y0 * N), int(x1 * N), int(y1 * N)
    tiles = [(tx, ty) for ty in range(ty0, ty1 + 1) for tx in range(tx0, tx1 + 1)]
    print(f"z{z}: {len(tiles)} tiles", file=sys.stderr)
    dem = np.zeros(((ty1 - ty0 + 1) * 256, (tx1 - tx0 + 1) * 256), np.float32)
    with cf.ThreadPoolExecutor(16) as ex:
        for (tx, ty), a in zip(tiles, ex.map(lambda t: fetch(z, *t), tiles)):
            dem[(ty - ty0) * 256:(ty - ty0 + 1) * 256, (tx - tx0) * 256:(tx - tx0 + 1) * 256] = a
    # crop to bbox exactly
    px0, py0 = int(round((x0 * N - tx0) * 256)), int(round((y0 * N - ty0) * 256))
    px1, py1 = int(round((x1 * N - tx0) * 256)), int(round((y1 * N - ty0) * 256))
    dem = dem[py0:py1, px0:px1]
    bounds = dict(x0=(tx0 + px0 / 256) / N, y0=(ty0 + py0 / 256) / N, x1=(tx0 + px1 / 256) / N, y1=(ty0 + py1 / 256) / N)
    return dem, bounds


def hillshade(dem, cellsize, az=315, alt=40, exag=1.0):
    gy, gx = np.gradient(dem * exag, cellsize)
    slope = np.arctan(np.hypot(gx, gy))
    aspect = np.arctan2(-gx, gy)
    azr, altr = math.radians(360 - az + 90), math.radians(alt)
    hs = np.sin(altr) * np.cos(slope) + np.cos(altr) * np.sin(slope) * np.cos(azr - aspect)
    return np.clip(hs, 0, 1)


def ramp(v, stops):
    """Piecewise-linear colour ramp; stops = [(value, (r,g,b)), ...]."""
    xs = np.array([s[0] for s in stops], np.float32)
    out = np.zeros(v.shape + (3,), np.float32)
    for c in range(3):
        out[..., c] = np.interp(v, xs, [s[1][c] for s in stops])
    return out


LAND = [(0, (196, 186, 150)), (150, (184, 176, 136)), (500, (170, 156, 118)), (1000, (150, 134, 104)),
        (1800, (132, 118, 98)), (3000, (170, 166, 160)), (5000, (220, 218, 214))]
SEA = [(-5000, (22, 46, 66)), (-2000, (30, 62, 86)), (-500, (40, 80, 104)), (-100, (54, 98, 120)), (0, (70, 116, 134))]


def render(dem, bounds, z, style):
    h, w = dem.shape
    lat_mid = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (bounds["y0"] + bounds["y1"]) / 2))))
    cell = 40075016.7 * math.cos(math.radians(lat_mid)) / (256 * 2 ** z)  # metres per pixel
    sea = dem <= 0.5
    # coastline-smoothed mask (Terrarium at low zoom has ragged coasts)
    sea = ndimage.binary_opening(sea, iterations=1) | (dem < -5)
    land_dem = np.where(sea, 0, dem)
    exag = style.get("exag", 1.0)
    hs = hillshade(ndimage.gaussian_filter(land_dem, style.get("smooth", 0.8)), cell, exag=exag)
    land = ramp(land_dem, LAND)
    shade = (0.45 + 0.75 * hs)[..., None]
    land = land * shade
    # depth for colouring: some tiles carry no bathymetry (flat 0), so blend with a distance-to-coast proxy
    dist_m = ndimage.distance_transform_edt(sea) * cell
    proxy = -np.minimum(dist_m / 1000.0 * 25.0, 3500.0)
    real = np.minimum(dem, 0)
    depth = np.where(real < -1, 0.5 * real + 0.5 * proxy, proxy)
    seac = ramp(ndimage.gaussian_filter(depth, 2), SEA)
    # subtle shading of the sea floor
    hs_sea = hillshade(ndimage.gaussian_filter(np.where(real < -1, real, proxy), 3), cell, exag=0.3)
    seac = seac * (0.85 + 0.25 * hs_sea)[..., None]
    img = np.where(sea[..., None], seac, land)
    # coast glow: lighter band in the sea along the coast
    dist = ndimage.distance_transform_edt(sea)
    glow = np.clip(1 - dist / style.get("glow", 6), 0, 1)[..., None] * sea[..., None]
    img = img * (1 - 0.35 * glow) + np.array([120, 160, 170]) * 0.35 * glow
    im = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    # coastline stroke
    edge = sea ^ ndimage.binary_erosion(sea)
    coast = Image.fromarray((edge * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
    im.paste((52, 60, 58), mask=coast.point(lambda v: int(v * 0.55)))
    return im, sea


def draw_hydro(im, bounds, style):
    import shapefile  # pyshp
    W, H = im.size
    d = ImageDraw.Draw(im, "RGBA")
    def px(lon, lat):
        x, y = lonlat_to_merc(lon, lat)
        return ((x - bounds["x0"]) / (bounds["x1"] - bounds["x0"]) * W, (y - bounds["y0"]) / (bounds["y1"] - bounds["y0"]) * H)
    blue = (92, 132, 150, 235)
    rw = style.get("river_w", 2)
    for name in ["ne_10m_rivers_lake_centerlines", "ne_10m_rivers_europe"]:
        sf = shapefile.Reader(str(ROOT / "data/ne" / name))
        for sh in sf.shapes():
            pts = sh.points
            parts = list(sh.parts) + [len(pts)]
            for a, b in zip(parts, parts[1:]):
                d.line([px(*p) for p in pts[a:b]], fill=blue, width=rw, joint="curve")
    for name in ["ne_10m_lakes", "ne_10m_lakes_europe"]:
        sf = shapefile.Reader(str(ROOT / "data/ne" / name))
        for sh in sf.shapes():
            pts = sh.points
            parts = list(sh.parts) + [len(pts)]
            for a, b in zip(parts, parts[1:]):
                poly = [px(*p) for p in pts[a:b]]
                if len(poly) > 2:
                    d.polygon(poly, fill=(62, 104, 124, 255), outline=(52, 60, 58, 160))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--name", required=True)
    ap.add_argument("--bbox", nargs=4, type=float, required=True, metavar=("W", "S", "E", "N"))
    ap.add_argument("--zoom", type=int, required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--exag", type=float, default=1.0)
    ap.add_argument("--smooth", type=float, default=0.8)
    ap.add_argument("--river-w", type=int, default=2)
    ap.add_argument("--no-rivers", action="store_true")
    ap.add_argument("--upscale", type=int, default=1, help="resample the DEM by this factor before shading")
    a = ap.parse_args()
    dem, bounds = mosaic(a.bbox, a.zoom)
    z = a.zoom
    if a.upscale > 1:
        dem = ndimage.zoom(dem, a.upscale, order=3)
        z = a.zoom + int(math.log2(a.upscale))
    style = dict(exag=a.exag, smooth=a.smooth, river_w=a.river_w, glow=6 * a.upscale)
    im, sea = render(dem, bounds, z, style)
    if not a.no_rivers:
        draw_hydro(im, bounds, style)
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    im.save(out / f"{a.name}.jpg", quality=92)
    np.save(out / f"{a.name}.sea.npy", np.packbits(sea))
    meta = dict(name=a.name, bbox=a.bbox, zoom=a.zoom, width=im.size[0], height=im.size[1], bounds=bounds,
                source="AWS Terrain Tiles (Terrarium) + Natural Earth 10m rivers/lakes")
    (out / f"{a.name}.json").write_text(json.dumps(meta, indent=1))
    print(json.dumps(meta))
