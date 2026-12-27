#!/usr/bin/env python3
"""Colour-threshold a raster map into a magenta mask for georef.py vectorize (for scans / flattened maps).
color_mask.py SRC.png OUT.png R G B [--tol 20] [--close 3]"""
import argparse, numpy as np
from PIL import Image
from scipy import ndimage
ap = argparse.ArgumentParser(); ap.add_argument("src"); ap.add_argument("out"); ap.add_argument("rgb", nargs=3, type=float)
ap.add_argument("--tol", type=float, default=20); ap.add_argument("--close", type=int, default=3)
a = ap.parse_args()
im = np.asarray(Image.open(a.src).convert("RGB"), float)
m = np.sqrt(((im - a.rgb) ** 2).sum(-1)) < a.tol
m = ndimage.binary_closing(m, iterations=a.close)
m = ndimage.binary_fill_holes(m) if False else m
out = np.zeros(m.shape + (4,), np.uint8); out[m] = (255, 0, 255, 255)
Image.fromarray(out).save(a.out)
