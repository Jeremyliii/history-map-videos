#!/usr/bin/env python3
"""Turn an episode's basemap layers (basemap.py output) into what the renderer loads:
public/basemap/<name>.webp (colour, alpha-feathered at the edges unless it is the first/base layer),
public/basemap/<name>.land.webp (white, alpha = land, same frame) and public/basemap/layers.json (draw order).

  web_layers.py EPISODE_DIR world eastmed aegean levant      (coarse -> fine)
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

Image.MAX_IMAGE_PIXELS = None
ep = Path(sys.argv[1]); names = sys.argv[2:]
src = ep / "basemap"; out = ep / "public" / "basemap"; out.mkdir(parents=True, exist_ok=True)
layers = []
for i, n in enumerate(names):
    meta = json.load(open(src / f"{n}.json"))
    im = Image.open(src / f"{n}.jpg").convert("RGB")
    W, H = im.size
    sea = np.unpackbits(np.load(src / f"{n}.sea.npy"))[: W * H].reshape(H, W).astype(bool)
    if i == 0:
        alpha = np.full((H, W), 255, np.uint8)
    else:
        f = max(8, int(min(W, H) * 0.12))   # wide feather: finer layers blend into coarser ones without a visible seam
        yy = np.minimum(np.arange(H), np.arange(H)[::-1])[:, None]
        xx = np.minimum(np.arange(W), np.arange(W)[::-1])[None, :]
        alpha = (np.clip(np.minimum(yy, xx) / f, 0, 1) * 255).astype(np.uint8)
    rgba = np.dstack([np.asarray(im), alpha])
    Image.fromarray(rgba, "RGBA").save(out / f"{n}.webp", quality=90, method=4)
    land = (~sea).astype(np.float32)
    land = ndimage.gaussian_filter(land, 0.7)            # anti-aliased coast
    la = (land * alpha / 255.0 * 255).astype(np.uint8)
    lm = np.dstack([np.full((H, W, 3), 255, np.uint8), la])
    Image.fromarray(lm, "RGBA").save(out / f"{n}.land.webp", quality=85, method=4)
    layers.append(dict(name=n, src=f"basemap/{n}.webp", land=f"basemap/{n}.land.webp", width=W, height=H, bounds=meta["bounds"],
                       zoom=meta["zoom"] + (1 if W > 4800 and meta["zoom"] == 14 else 0)))
    print(n, W, H, file=sys.stderr)
(out / "layers.json").write_text(json.dumps(layers, indent=1))
