#!/usr/bin/env python3
"""Build this episode's map data (polities, places, routes) as GeoJSON/JSON for the renderer.

  ../../.venv/bin/python build_geo.py

Polities traced from georeferenced source maps (tools/georef.py, see sources.md) are combined with
hand-placed outlines (lon/lat written below, each with the map it was read from). Everything is clipped
to land at render time, so outlines may run into the sea.
"""
import json
from pathlib import Path
from shapely.geometry import shape, mapping, Polygon, MultiPolygon, box
from shapely.ops import unary_union

HERE = Path(__file__).parent
DER = HERE.parent.parent / "sources" / "derived"
OUT = HERE / "public" / "geo"; OUT.mkdir(parents=True, exist_ok=True)


def load(name):
    return unary_union([shape(f["geometry"]) for f in json.load(open(DER / f"{name}.geojson"))["features"]])


def largest(g, n=1):
    parts = sorted(getattr(g, "geoms", [g]), key=lambda p: -p.area)
    return unary_union(parts[:n])


def chaikin(pts, n=4):
    pts = list(pts)
    for _ in range(n):
        out = []
        for i in range(len(pts)):
            a, b = pts[i], pts[(i + 1) % len(pts)]
            out += [(0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]), (0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1])]
        pts = out
    return pts


def P(*pts, smooth=True):
    """hand-placed outline; corners rounded (Chaikin) so it reads as an approximate sphere, not a surveyed border"""
    return Polygon(chaikin(pts) if smooth else pts)


# ---- c. 1250-1200 BC -------------------------------------------------------------------------------
cyprus = P((32.1, 34.45), (32.2, 35.25), (33.0, 35.45), (34.0, 35.5), (34.65, 35.75), (34.6, 35.4), (34.0, 34.85), (33.6, 34.75), (32.8, 34.55))
ugarit = P((35.70, 36.30), (36.25, 36.20), (36.40, 35.75), (36.25, 35.20), (35.85, 35.15), (35.70, 35.60))   # after Enyavar 1200 BCE (Ugarit kingdom: coast Mt Kasios - Gibala)
hatti = load("hittite_max").difference(cyprus.buffer(0.2)).difference(ugarit)
hatti = hatti.union(P((39.0, 38.9), (40.6, 39.0), (40.6, 37.2), (39.0, 36.9)).intersection(hatti.buffer(0.6)))  # smooth frame edge
egypt = load("ane1200_ffba18")
egypt = unary_union([p for p in getattr(egypt, "geoms", [egypt]) if p.area > 0.5])   # drop label specks
assyria = Polygon(largest(load("ane1200_3e98d0")).exterior)  # outer ring only: label letters left holes
kassite = P((42.9, 34.1), (43.9, 34.3), (44.9, 33.9), (46.3, 33.0), (47.9, 31.4), (48.2, 30.2), (47.2, 29.7), (45.8, 30.5), (44.3, 31.2), (43.2, 32.3), (42.7, 33.4))  # after Enyavar 1200 BCE
elam = P((47.0, 33.6), (48.6, 33.3), (50.6, 31.6), (52.8, 30.3), (53.6, 29.4), (52.4, 28.9), (50.4, 29.7), (48.7, 30.5), (47.5, 31.9))                              # after Enyavar 1200 BCE
mycenaean = P((20.9, 38.9), (22.6, 39.5), (23.6, 38.9), (24.6, 38.3), (25.6, 37.6), (26.1, 36.6), (26.5, 35.0), (24.0, 34.8), (23.0, 35.3), (21.3, 36.5), (20.6, 37.8))  # palace states + Crete, after Enyavar "Achaia"
alashiya = cyprus
assyria = assyria.difference(kassite)

# ---- c. 1100-900 BC (aftermath) ----------------------------------------------------------------------
# after Enyavar "Ancient Near East 0900BC" and WP "Syro-Hittite states" (approximate)
# Enyavar draws the "Luwian" (Syro-Hittite) states c. 900 BC as circles around their capitals; keep those, drop label glyphs
_nh = load("ane0900_e5447f")
neo_hittite = unary_union([Polygon(p.exterior).buffer(-0.12).buffer(0.12) for p in getattr(_nh, "geoms", [_nh]) if p.area > 0.25])  # opening removes label-glyph strokes
phoenicia = P((35.05, 33.05), (35.35, 33.05), (35.75, 34.0), (36.05, 34.95), (35.85, 34.95), (35.55, 34.1), (35.1, 33.3))
philistia = P((34.15, 31.25), (34.55, 31.25), (34.95, 31.85), (34.75, 31.95), (34.45, 31.75))
egypt_after = egypt.intersection(P((24, 20), (34.3, 20), (34.3, 31.4), (24, 31.4)))
hatti_core = load("ane1200_e5447f")


def fc(**geoms):
    return dict(type="FeatureCollection", features=[dict(type="Feature", properties=dict(id=k), geometry=mapping(v.simplify(0.01)))
                                                    for k, v in geoms.items()])


json.dump(fc(hatti=hatti, egypt=egypt, assyria=assyria, kassite=kassite, elam=elam, mycenaean=mycenaean, alashiya=alashiya,
             ugarit=ugarit, neo_hittite=neo_hittite, phoenicia=phoenicia, philistia=philistia, egypt_after=egypt_after),
          open(OUT / "polities.geojson", "w"))
print("polities written", OUT / "polities.geojson")
