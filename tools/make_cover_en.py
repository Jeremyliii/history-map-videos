#!/usr/bin/env python3
"""English 16:9 thumbnail / banner in the same design as make_cover.py (picture full-bleed, red series tag as wide as the
title, very large gold title, one white line under it). Sizes come from measured text width (Latin letters).
make_cover_en.py <picture> <out.jpg> <tag> <title lines joined by |> <subtitle> [x-centre] [width height] [y-centre 0..1]"""
import subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

GOLD, WHITE = (255, 205, 80), (255, 250, 240)


def font(name, size):
    return ImageFont.truetype(subprocess.run(["fc-match", "-f", "%{file}", name], capture_output=True, text=True).stdout.strip(), int(size))


def main(pic, out, tag, title, sub, cx="0.5", w="1280", h="720", cy="0.5"):
    W, H = int(w), int(h)
    im = Image.open(pic).convert("RGB")
    s = max(H / im.height, W / im.width)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x0 = max(0, min(im.width - W, round(im.width * float(cx) - W / 2)))
    y0 = max(0, min(im.height - H, round(im.height * float(cy) - H / 2)))
    im = im.crop((x0, y0, x0 + W, y0 + H))
    shade = Image.new("L", (W, H), 0)
    ImageDraw.Draw(shade).rectangle((0, H * 0.18, W, H * 0.82), fill=120)
    im = Image.composite(Image.new("RGB", (W, H), (0, 0, 0)), im, shade.filter(ImageFilter.GaussianBlur(H * 0.09)))
    d = ImageDraw.Draw(im)
    lines = title.split("|")
    SERIF, SANS = "Noto Serif:style=Black", "Noto Sans:style=Bold"
    big = int(H * 0.30)
    while big > 20 and (max(d.textlength(l, font=font(SERIF, big)) for l in lines) > W * 0.88 or len(lines) * big * 1.08 > H * 0.52):
        big -= 2
    fb = font(SERIF, big)
    tw_title = max(d.textlength(l, font=fb) for l in lines)
    fs = font(SANS, H * 0.062)
    size = int(H * 0.04)
    while size < big * 0.5 and d.textlength(tag, font=font(SANS, size + 2)) + (size + 2) * 0.9 <= tw_title:
        size += 2
    ft = font(SANS, size)
    bh = size * 1.6
    block = bh + 14 + len(lines) * big * 1.08 + (H * 0.11 if sub else 0)
    y = H / 2 - block / 2
    d.rounded_rectangle(((W - tw_title) / 2, y, (W + tw_title) / 2, y + bh), 12, fill=(170, 30, 20))
    d.text((W / 2, y + bh / 2), tag, font=ft, fill=WHITE, anchor="mm")
    y += bh + 14
    for l in lines:
        d.text((W / 2, y + big * 0.54), l, font=fb, fill=GOLD, anchor="mm", stroke_width=max(4, big // 22), stroke_fill=(0, 0, 0))
        y += big * 1.08
    if sub:
        d.text((W / 2, y + H * 0.055), sub, font=fs, fill=WHITE, anchor="mm", stroke_width=5, stroke_fill=(0, 0, 0))
    im.save(out, quality=93)


main(*sys.argv[1:])
