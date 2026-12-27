#!/usr/bin/env python3
"""2.5D parallax layers for an illustration: Depth-Anything-V2-Small (open source, Apache-2.0) depth map ->
foreground cut-out (nearest ~35 %) + background with the foreground hole filled (normalised-convolution inpaint).

  tools/prodanalysis/.venv/bin/python tools/parallax.py ILLUS_DIR NAME [NAME ...]
writes ILLUS_DIR/layers/NAME_fg.png (RGBA) and NAME_bg.png; the renderer moves the fg ~1.8x the bg."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
import torch
from transformers import pipeline

d = Path(sys.argv[1]); out = d / "layers"; out.mkdir(exist_ok=True)
pipe = pipeline("depth-estimation", model="depth-anything/Depth-Anything-V2-Small-hf", device=-1)
for name in sys.argv[2:]:
    im = Image.open(d / f"{name}.png").convert("RGB")
    depth = np.asarray(pipe(im)["depth"].resize(im.size), np.float32)
    depth = (depth - depth.min()) / (np.ptp(depth) + 1e-6)          # 1 = near
    thr = np.percentile(depth, 65)
    m = ndimage.binary_opening(depth > thr, iterations=3)
    lab, n = ndimage.label(m)                                       # keep big near regions only
    if n:
        sizes = ndimage.sum(m, lab, range(1, n + 1))
        m = np.isin(lab, 1 + np.nonzero(sizes > m.size * 0.01)[0])
    m = ndimage.binary_fill_holes(m)
    alpha = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))
    fg = im.copy(); fg.putalpha(alpha)
    fg.save(out / f"{name}_fg.png")
    # background: fill the (dilated) foreground area from its surroundings
    hole = ndimage.binary_dilation(m, iterations=14)
    a = np.asarray(im, np.float32); known = (~hole).astype(np.float32)
    filled = a.copy()
    for sigma in (4, 8, 16, 32, 64):
        num = np.stack([ndimage.gaussian_filter(a[..., c] * known, sigma) for c in range(3)], -1)
        den = ndimage.gaussian_filter(known, sigma)[..., None]
        est = num / np.maximum(den, 1e-4)
        take = (hole & (den[..., 0] > 0.02))[..., None] & (filled == a)
        filled = np.where(take, est, filled)
    bg = Image.fromarray(np.clip(filled, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
    bg.save(out / f"{name}_bg.png")
    print(name, "fg share", round(float(m.mean()), 2))
