#!/usr/bin/env python3
"""Cover for a history episode (fixed layout): the series name as a large white masthead across
the top, the episode number in a small red chip under it, then the gold title (smaller than before) and one white
line.  No decorative rules.
make_cover.py <picture> <out.jpg> <tag "系列名·第N期"> <title lines joined by |> <subtitle> [x-centre 0..1] [width height]"""
import subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

GOLD, WHITE, RED = (255, 205, 80), (255, 250, 240), (170, 30, 20)
SERIF, SANS = "Noto Serif CJK SC:style=Black", "Noto Sans CJK SC:style=Bold"
TITLE_SCALE = 0.74   # full-width title read too large


def font(name, size):
    return ImageFont.truetype(subprocess.run(["fc-match", "-f", "%{file}", name], capture_output=True, text=True).stdout.strip(), int(size))


def spread(d, text, f, x0, x1, y, fill, stroke):
    """Draw text so the first glyph's ink starts at x0 and the last glyph's ink ends at x1."""
    ws = [d.textlength(c, font=f) for c in text]
    l0 = d.textbbox((0, 0), text[0], font=f)[0]
    rn = ws[-1] - d.textbbox((0, 0), text[-1], font=f)[2]
    gap = ((x1 - x0) - (sum(ws) - l0 - rn)) / (len(text) - 1)
    x = x0 - l0
    for c, w in zip(text, ws):
        d.text((x, y), c, font=f, fill=fill, stroke_width=stroke, stroke_fill=(0, 0, 0))
        x += w + gap


def main(pic, out, tag, title, sub, cx="0.5", w="1080", h="1920"):
    W, H = int(w), int(h)
    series, _, ep = tag.replace(" ", "").partition("·")
    im = Image.open(pic).convert("RGB")
    s = max(H / im.height, W / im.width)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x0 = max(0, min(im.width - W, round(im.width * float(cx) - W / 2)))
    y0 = (im.height - H) // 2
    im = im.crop((x0, y0, x0 + W, y0 + H))
    shade = Image.new("L", (W, H), 0)
    ImageDraw.Draw(shade).rectangle((0, H * 0.04, W, H * 0.72), fill=110)  # darker behind the words, soft edges
    im = Image.composite(Image.new("RGB", (W, H), (0, 0, 0)), im, shade.filter(ImageFilter.GaussianBlur(140)))
    d = ImageDraw.Draw(im)

    lines = title.split("|")
    big = min(int((W - 100) / max(len(l) for l in lines)), 250, int((H * 0.62 - 180) / (len(lines) * 1.12))) * TITLE_SCALE
    fb, fs = font(SERIF, big), font(SANS, 54)

    # masthead: as wide as the upright cover allows, the same size on the wide cover
    size = min((W - 140) / (len(series) * 1.3), H * 0.135)
    span = len(series) * size * 1.3
    top = H * 0.05
    spread(d, series, font(SERIF, size), (W - span) / 2, (W + span) / 2, top, WHITE, 6)
    chip_y = top + size * 1.42
    if ep:
        fe = font(SANS, size * 0.42)
        we, ch = d.textlength(ep, font=fe), size * 0.64
        d.rectangle(((W - we) / 2 - ch * 0.45, chip_y, (W + we) / 2 + ch * 0.45, chip_y + ch), fill=RED)
        d.text((W / 2, chip_y + ch / 2), ep, font=fe, fill=WHITE, anchor="mm")
        chip_y += ch

    # title block centred in the space between the chip and 3/4 of the height
    block = len(lines) * big * 1.14 + 90
    y = chip_y + max(40, ((H * 0.76 - chip_y) - block) / 2)
    for l in lines:
        d.text(((W - d.textlength(l, font=fb)) / 2, y), l, font=fb, fill=GOLD, stroke_width=7, stroke_fill=(0, 0, 0))
        y += big * 1.14
    d.text(((W - d.textlength(sub, font=fs)) / 2, y + 26), sub, font=fs, fill=WHITE, stroke_width=5, stroke_fill=(0, 0, 0))
    im.save(out, quality=93)


main(*sys.argv[1:])
