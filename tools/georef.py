#!/usr/bin/env python3
"""Georeference a source map (scan or rendered SVG) and turn its colour layers into GeoJSON.

Workflow (all coordinates in normalised Web Mercator internally, lon/lat in outputs):
  1) fit:   rough GCPs (pixel -> lon/lat, read off the map: cities, graticule) give a first 2nd-order polynomial;
            then the map's own coastline is matched to the real coastline (DEM sea mask of a basemap layer)
            with ICP (iterative closest point + polynomial least squares, outliers trimmed). Writes <name>.georef.json
            with the transform and the residuals, and a check image (source coast warped over the real coast).
  2) vectorize: a black-on-transparent mask PNG (svg_layer.py, or a colour threshold of a scan) -> GeoJSON polygons.
  3) warp:  source image resampled into a basemap layer's frame (for side-by-side / overlay checks).

  georef.py fit SRC.png --sea-rgb 0 145 209 [--sea-tol 40] --gcp gcps.json --layer basemap/aegean.json --out sources/derived/stpol
  georef.py vectorize MASK.png --georef X.georef.json --out layer.geojson [--min-area-km2 4] [--simplify-m 300]
  georef.py warp SRC.png --georef X.georef.json --layer basemap/aegean.json --out warped.png
"""
import argparse, json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from scipy.spatial import cKDTree

Image.MAX_IMAGE_PIXELS = None


def merc(lon, lat):
    lon, lat = np.asarray(lon, float), np.asarray(lat, float)
    s = np.sin(np.radians(lat))
    return (lon + 180) / 360, 0.5 - np.log((1 + s) / (1 - s)) / (4 * np.pi)


def unmerc(x, y):
    lon = np.asarray(x) * 360 - 180
    lat = np.degrees(np.arctan(np.sinh(np.pi * (1 - 2 * np.asarray(y)))))
    return lon, lat


def terms(u, v, order):
    u, v = np.asarray(u, float), np.asarray(v, float)
    t = [np.ones_like(u), u, v]
    if order >= 2: t += [u * u, u * v, v * v]
    if order >= 3: t += [u ** 3, u * u * v, u * v * v, v ** 3]
    return np.stack(t, -1)


class Poly:
    """(u,v) -> (x,y) polynomial, inputs normalised by center/scale for conditioning."""
    def __init__(self, order=2, cu=0, cv=0, s=1, cx=None, cy=None):
        self.order, self.cu, self.cv, self.s, self.cx, self.cy = order, cu, cv, s, cx, cy

    def fit(self, u, v, x, y, w=None):
        u, v = np.asarray(u, float), np.asarray(v, float)
        self.cu, self.cv, self.s = float(u.mean()), float(v.mean()), float(max(u.std(), v.std(), 1e-12))
        A = terms((u - self.cu) / self.s, (v - self.cv) / self.s, self.order)
        if w is not None: A, x, y = A * w[:, None], x * w, y * w
        self.cx = np.linalg.lstsq(A, x, rcond=None)[0]
        self.cy = np.linalg.lstsq(A, y, rcond=None)[0]
        return self

    def __call__(self, u, v):
        A = terms((np.asarray(u) - self.cu) / self.s, (np.asarray(v) - self.cv) / self.s, self.order)
        return A @ self.cx, A @ self.cy

    def to_json(self):
        return dict(order=self.order, cu=self.cu, cv=self.cv, s=self.s, cx=list(self.cx), cy=list(self.cy))

    @classmethod
    def from_json(cls, d):
        return cls(d["order"], d["cu"], d["cv"], d["s"], np.array(d["cx"]), np.array(d["cy"]))


def coast_points(sea):
    edge = sea & ~ndimage.binary_erosion(sea)
    ys, xs = np.nonzero(edge)
    return xs.astype(float), ys.astype(float)


def load_layer(path):
    meta = json.load(open(path))
    sea = np.unpackbits(np.load(str(path).replace(".json", ".sea.npy")))[: meta["width"] * meta["height"]]
    return meta, sea.reshape(meta["height"], meta["width"]).astype(bool)


def layer_px_to_merc(meta, px, py):
    b = meta["bounds"]
    return b["x0"] + px / meta["width"] * (b["x1"] - b["x0"]), b["y0"] + py / meta["height"] * (b["y1"] - b["y0"])


def source_sea(img, rgb, tol, close=3):
    a = np.asarray(Image.open(img).convert("RGB"), float)
    d = np.sqrt(((a - np.array(rgb)) ** 2).sum(-1))
    sea = d < tol
    sea = ndimage.binary_closing(sea, iterations=close)
    sea = ndimage.binary_opening(sea, iterations=1)
    # keep only big sea bodies
    lab, n = ndimage.label(sea)
    sizes = ndimage.sum(sea, lab, range(1, n + 1))
    keep = np.isin(lab, 1 + np.nonzero(sizes > 400)[0])
    return keep


def cmd_fit(a):
    gcps = json.load(open(a.gcp))  # [{"px":[x,y],"lonlat":[lon,lat],"name":...}]
    u = np.array([g["px"][0] for g in gcps]); v = np.array([g["px"][1] for g in gcps])
    gx, gy = merc([g["lonlat"][0] for g in gcps], [g["lonlat"][1] for g in gcps])
    order0 = 1 if len(gcps) < 8 else 2
    T = Poly(order0).fit(u, v, gx, gy)
    res0 = np.hypot(*(np.array(T(u, v)) - np.array([gx, gy])))
    meta, tsea = load_layer(a.layer)
    tx, ty = coast_points(tsea)
    tmx, tmy = layer_px_to_merc(meta, tx, ty)
    tree = cKDTree(np.c_[tmx, tmy])
    ssea = source_sea(a.src, a.sea_rgb, a.sea_tol)
    if a.crop:
        x0, y0, x1, y1 = a.crop
        m = np.zeros_like(ssea); m[y0:y1, x0:x1] = True
        ssea_edge_mask = m
    else:
        ssea_edge_mask = np.ones_like(ssea)
    # source frame border is not a coastline
    ssea[:2, :] = ssea[-2:, :] = False; ssea[:, :2] = ssea[:, -2:] = False
    su, sv = coast_points(ssea)
    inside = (su > 3) & (sv > 3) & (su < ssea.shape[1] - 4) & (sv < ssea.shape[0] - 4) & ssea_edge_mask[sv.astype(int), su.astype(int)]
    su, sv = su[inside], sv[inside]
    if len(su) > 40000:
        idx = np.random.default_rng(0).choice(len(su), 40000, replace=False); su, sv = su[idx], sv[idx]
    km_per_unit = 40075.0 * math.cos(math.radians(float(np.mean([g["lonlat"][1] for g in gcps]))))
    history = []
    for it in range(a.iters):
        order = a.order if it >= 3 else min(a.order, order0)
        mx, my = T(su, sv)
        d, j = tree.query(np.c_[mx, my])
        cutoff = max(np.percentile(d, 70) * 2.0, 0.6 / km_per_unit)
        ok = d < cutoff
        # GCPs stay in the fit with weight so the transform does not drift along the coast
        U = np.r_[su[ok], u]; V = np.r_[sv[ok], v]
        X = np.r_[tmx[j[ok]], gx]; Y = np.r_[tmy[j[ok]], gy]
        w = np.r_[np.ones(ok.sum()), np.full(len(u), a.gcp_weight)]
        T = Poly(order).fit(U, V, X, Y, w)
        history.append(dict(iter=it, order=order, median_km=float(np.median(d) * km_per_unit), used=int(ok.sum())))
    mx, my = T(su, sv)
    d, _ = tree.query(np.c_[mx, my])
    resg = np.hypot(*(np.array(T(u, v)) - np.array([gx, gy]))) * km_per_unit
    out = dict(src=str(a.src), size=list(Image.open(a.src).size), transform=T.to_json(),
               coast_median_km=float(np.median(d) * km_per_unit), coast_p90_km=float(np.percentile(d, 90) * km_per_unit),
               gcp_residual_km={g.get("name", str(i)): round(float(r), 2) for i, (g, r) in enumerate(zip(gcps, resg))},
               gcp_only_residual_km=round(float(np.median(res0) * km_per_unit), 2), history=history[-3:])
    Path(a.out + ".georef.json").write_text(json.dumps(out, indent=1))
    print(json.dumps({k: v for k, v in out.items() if k != "transform"}, indent=1))
    # check image: real coast (grey) + warped source coast (red) in the layer frame
    W, H = meta["width"], meta["height"]
    im = Image.new("RGB", (W, H), "white"); dr = ImageDraw.Draw(im)
    for x, y in zip(tx, ty): dr.point((x, y), fill=(120, 120, 120))
    b = meta["bounds"]
    for x, y in zip((mx - b["x0"]) / (b["x1"] - b["x0"]) * W, (my - b["y0"]) / (b["y1"] - b["y0"]) * H):
        dr.point((x, y), fill=(230, 0, 0))
    im.thumbnail((2400, 2400)); im.save(a.out + ".coastcheck.png")


def transform_from(path):
    g = json.load(open(path))
    return Poly.from_json(g["transform"]), g


def cmd_vectorize(a):
    import rasterio.features
    from shapely.geometry import shape, mapping, Polygon, MultiPolygon
    from shapely.ops import unary_union
    from shapely import transform as shp_transform2
    T, g = transform_from(a.georef)
    im = Image.open(a.mask)
    sx, sy = g["size"][0] / im.width, g["size"][1] / im.height
    rgba = np.asarray(im.convert("RGBA")).astype(int)
    sel = np.abs(rgba[..., :3] - np.array(a.rgb)).sum(-1) < 60
    m = ((rgba[..., 3] > 127) & sel).astype(np.uint8)  # only the selected shapes (svg_layer paints them magenta)
    m = ndimage.binary_closing(m, iterations=a.close).astype(np.uint8) if a.close else m
    polys = [shape(geom) for geom, val in rasterio.features.shapes(m, mask=m.astype(bool)) if val == 1]
    polys = [p.buffer(0) for p in polys if p.area >= 4]   # drop specks (px^2) that break simplification
    from shapely.ops import transform as ops_transform
    import warnings; warnings.filterwarnings("ignore", category=DeprecationWarning)
    def f(x, y, z=None):
        X, Y = T(np.asarray(x, float) * sx, np.asarray(y, float) * sy)
        lon, lat = unmerc(X, Y)
        return lon, lat
    geo = unary_union([ops_transform(f, p).buffer(0) for p in polys if not p.is_empty])
    if a.fill_holes_km2:  # holes left by labels/route lines drawn over the fill
        from shapely.geometry import Polygon as _P
        lim = a.fill_holes_km2 / (111.32 ** 2)
        def fill(pg):
            return _P(pg.exterior, [r for r in pg.interiors if _P(r).area > lim])
        geo = unary_union([fill(g) for g in (geo.geoms if hasattr(geo, "geoms") else [geo])])
    lat0 = geo.centroid.y
    deg_m = 111320.0
    tol = a.simplify_m / deg_m
    geo = geo.simplify(tol, preserve_topology=True).buffer(0)
    parts = list(geo.geoms) if isinstance(geo, MultiPolygon) else [geo]
    min_deg2 = a.min_area_km2 / (111.32 ** 2 * math.cos(math.radians(lat0)))
    parts = [p for p in parts if p.area >= min_deg2]
    geo = MultiPolygon(parts)
    fc = dict(type="FeatureCollection", features=[dict(type="Feature", properties=dict(source=a.mask, name=a.name or ""), geometry=mapping(geo))])
    Path(a.out).write_text(json.dumps(fc))
    print(f"{a.out}: {len(parts)} parts")


def cmd_warp(a):
    T, g = transform_from(a.georef)
    meta = json.load(open(a.layer))
    W, H = meta["width"], meta["height"]
    scale = a.scale
    w, h = int(W * scale), int(H * scale)
    # invert numerically: fit the inverse polynomial on a grid of source points
    sw, sh = g["size"]
    gu, gv = np.meshgrid(np.linspace(0, sw, 60), np.linspace(0, sh, 60))
    mx, my = T(gu.ravel(), gv.ravel())
    inv = Poly(3).fit(mx, my, gu.ravel(), gv.ravel())
    b = meta["bounds"]
    yy, xx = np.mgrid[0:h, 0:w]
    MX = b["x0"] + (xx + 0.5) / w * (b["x1"] - b["x0"]); MY = b["y0"] + (yy + 0.5) / h * (b["y1"] - b["y0"])
    U, V = inv(MX.ravel(), MY.ravel())
    src = np.asarray(Image.open(a.src).convert("RGB"))
    out = np.zeros((h * w, 3), np.uint8) + 255
    ok = (U >= 0) & (V >= 0) & (U < src.shape[1] - 1) & (V < src.shape[0] - 1)
    out[ok] = src[V[ok].astype(int), U[ok].astype(int)]
    Image.fromarray(out.reshape(h, w, 3)).save(a.out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest="cmd", required=True)
    f = sp.add_parser("fit"); f.add_argument("src"); f.add_argument("--sea-rgb", nargs=3, type=float, required=True)
    f.add_argument("--sea-tol", type=float, default=40); f.add_argument("--gcp", required=True); f.add_argument("--layer", required=True)
    f.add_argument("--out", required=True); f.add_argument("--order", type=int, default=2); f.add_argument("--iters", type=int, default=25)
    f.add_argument("--gcp-weight", type=float, default=20.0); f.add_argument("--crop", nargs=4, type=int)
    v = sp.add_parser("vectorize"); v.add_argument("mask"); v.add_argument("--georef", required=True); v.add_argument("--out", required=True)
    v.add_argument("--min-area-km2", type=float, default=4); v.add_argument("--simplify-m", type=float, default=300)
    v.add_argument("--close", type=int, default=0); v.add_argument("--fill-holes-km2", type=float, default=2000); v.add_argument("--rgb", nargs=3, type=int, default=[255, 0, 255]); v.add_argument("--name")
    w = sp.add_parser("warp"); w.add_argument("src"); w.add_argument("--georef", required=True); w.add_argument("--layer", required=True)
    w.add_argument("--out", required=True); w.add_argument("--scale", type=float, default=0.25)
    a = ap.parse_args()
    dict(fit=cmd_fit, vectorize=cmd_vectorize, warp=cmd_warp)[a.cmd](a)
