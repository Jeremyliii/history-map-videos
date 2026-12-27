#!/usr/bin/env python3
"""Upright/landscape cover for a history episode: one illustration full-bleed, a bold series tag
optically aligned to the title edges, a very large title in the middle and a concise subtitle under it.
make_cover.py <picture> <out.jpg> <tag> <title lines joined by |> <subtitle> [x-centre 0..1] [width height]"""
import os
import subprocess
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

GOLD, WHITE, RED = (255, 205, 80), (255, 250, 240), (170, 30, 20)
TITLE_FONT = "Noto Serif CJK SC:style=Black"
SANS_FONT = "Noto Sans CJK SC:style=Bold"
_FONT_PATHS = {}


def font(name, size):
    path = _FONT_PATHS.get(name)
    if path is None:
        path = subprocess.run(["fc-match", "-f", "%{file}", name], capture_output=True, text=True).stdout.strip()
        _FONT_PATHS[name] = path
    return ImageFont.truetype(path, size)


def tracked_layout(d, text, f, tracking=0.0):
    """Return (positions, ink_l, ink_t, ink_r, ink_b) for text drawn character-by-character."""
    x = 0.0
    pos = []
    ink_l, ink_t, ink_r, ink_b = float("inf"), float("inf"), float("-inf"), float("-inf")
    for i, ch in enumerate(text):
        l, t, r, b = d.textbbox((0, 0), ch, font=f)
        pos.append((x, ch))
        if r > l and b > t:
            ink_l = min(ink_l, x + l)
            ink_t = min(ink_t, t)
            ink_r = max(ink_r, x + r)
            ink_b = max(ink_b, b)
        x += d.textlength(ch, font=f) + (tracking if i < len(text) - 1 else 0.0)
    if ink_l == float("inf"):
        return pos, 0.0, 0.0, 0.0, 0.0
    return pos, ink_l, ink_t, ink_r, ink_b


def fit_size(d, text, font_name, target_w, max_size, min_size=24):
    """Largest font size in [min_size, max_size] whose natural ink width fits inside target_w."""
    lo, hi = min_size, max(min_size, int(max_size))
    best = lo
    while lo <= hi:
        mid = (lo + hi) // 2
        _, l, _, r, _ = tracked_layout(d, text, font(font_name, mid), 0.0)
        if r - l <= target_w:
            best = mid
            lo = mid + 1
        else:
            hi = mid - 1
    return best


def draw_tracked(d, pos, ox, oy, f, fill):
    for x, ch in pos:
        d.text((round(ox + x), round(oy)), ch, font=f, fill=fill)


def main(pic, out, tag, title, sub, cx="0.5", w="1080", h="1920"):
    W, H = int(w), int(h)
    im = Image.open(pic).convert("RGB")
    s = max(H / im.height, W / im.width)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    x0 = max(0, min(im.width - W, round(im.width * float(cx) - W / 2)))
    y0 = (im.height - H) // 2
    im = im.crop((x0, y0, x0 + W, y0 + H))

    tmp_draw = ImageDraw.Draw(im)
    lines = [l for l in title.split("|") if l]
    max_chars = max(len(l) for l in lines)
    side_margin = max(68, round(W * 0.062))
    big = min(
        int((W - 2 * side_margin) / max_chars),
        255,
        int((H * 0.50) / (len(lines) * 1.12)),
    )
    fb = font(TITLE_FONT, big)
    title_stroke = max(6, round(big * 0.036))

    # Measure optical gold-fill bounds of each title line when optically centered
    line_step = round(big * 1.12)
    title_metrics = []
    title_ink_left = float("inf")
    title_ink_right = float("-inf")
    for l_text in lines:
        bl, bt, br, bb = tmp_draw.textbbox((0, 0), l_text, font=fb)
        x_draw = round(W / 2 - (bl + br) / 2)
        title_metrics.append((l_text, x_draw, bl, bt, br, bb))
        title_ink_left = min(title_ink_left, x_draw + bl)
        title_ink_right = max(title_ink_right, x_draw + br)
    target_w = title_ink_right - title_ink_left
    title_rel_top = title_metrics[0][3]
    title_rel_bot = (len(lines) - 1) * line_step + title_metrics[-1][5]
    title_ink_h = title_rel_bot - title_rel_top

    # Split series tag on middle dot; stack into two lines when one line would shrink too much
    parts = [p.strip() for p in tag.replace("•", "·").split("·") if p.strip()]
    main_tag = parts[0] if parts else tag
    ep_tag = "·".join(parts[1:]) if len(parts) > 1 else None
    single_tag = f"{main_tag}·{ep_tag}" if ep_tag else main_tag

    s1 = fit_size(tmp_draw, single_tag, SANS_FONT, target_w, round(big * 0.68))
    two_line = ep_tag is not None and s1 < max(112, round(big * 0.54))

    if two_line:
        tag_size = fit_size(tmp_draw, main_tag, SANS_FONT, target_w, round(big * 0.70))
        ft = font(SANS_FONT, tag_size)
        _, l0, _, r0, _ = tracked_layout(tmp_draw, main_tag, ft, 0.0)
        tag_track = max(0.0, (target_w - (r0 - l0)) / (len(main_tag) - 1)) if len(main_tag) > 1 else 0.0
        tag_pos, tl, tt, tr, tb = tracked_layout(tmp_draw, main_tag, ft, tag_track)
        tag_ink_h = tb - tt

        ep_size = fit_size(tmp_draw, ep_tag, SANS_FONT, target_w * 0.85, max(68, round(tag_size * 0.58)))
        fep = font(SANS_FONT, ep_size)
        ep_track = round(ep_size * 0.18)
        ep_pos, el, et, er, eb = tracked_layout(tmp_draw, ep_tag, fep, ep_track)
        if er - el > target_w:
            ep_track = 0.0
            ep_pos, el, et, er, eb = tracked_layout(tmp_draw, ep_tag, fep, 0.0)
        ep_ink_h = eb - et

        pad_x = round(tag_size * 0.18)
        pad_top = round(tag_size * 0.18)
        gap_tag_ep = round(ep_size * 0.28)
        pad_bot = round(tag_size * 0.18)
        box_h = pad_top + tag_ink_h + gap_tag_ep + ep_ink_h + pad_bot
    else:
        tag_size = s1
        ft = font(SANS_FONT, tag_size)
        _, l0, _, r0, _ = tracked_layout(tmp_draw, single_tag, ft, 0.0)
        tag_track = max(0.0, (target_w - (r0 - l0)) / (len(single_tag) - 1)) if len(single_tag) > 1 else 0.0
        tag_pos, tl, tt, tr, tb = tracked_layout(tmp_draw, single_tag, ft, tag_track)
        tag_ink_h = tb - tt

        pad_x = round(tag_size * 0.18)
        pad_top = round(tag_size * 0.22)
        pad_bot = round(tag_size * 0.22)
        box_h = pad_top + tag_ink_h + pad_bot

    # Subtitle slightly smaller than before for clearer hierarchy
    sub_max = max(46, min(58, round(min(W, H) * 0.052)))
    sub_size = fit_size(tmp_draw, sub, SANS_FONT, W - 2 * side_margin, sub_max, min_size=24) if sub else sub_max
    fs = font(SANS_FONT, sub_size)
    sub_stroke = max(4, round(sub_size * 0.08))
    if sub:
        sl, st, sr, sb = tmp_draw.textbbox((0, 0), sub, font=fs)
        sub_ink_h = sb - st
    else:
        sl = st = sr = sb = sub_ink_h = 0

    gap_tag_title = round(big * 0.18)
    gap_title_sub = round(big * 0.22) if sub else 0
    total_h = box_h + gap_tag_title + title_ink_h + gap_title_sub + sub_ink_h
    min_margin = round(H * 0.05)
    top_y = round((H - total_h) / 2 - H * 0.025)
    top_y = max(min_margin, min(top_y, round(H - total_h - min_margin)))

    box_top = top_y
    box_bot = box_top + box_h
    title_top = box_bot + gap_tag_title
    title_bot = title_top + title_ink_h
    sub_top = title_bot + gap_title_sub
    sub_bot = sub_top + sub_ink_h

    # Soft dark band behind the title & subtitle for contrast
    shade = Image.new("L", (W, H), 0)
    sd = ImageDraw.Draw(shade)
    band_top = max(0, min(H * 0.29, title_top - 40))
    band_bot = min(H, max(H * 0.71, sub_bot + 40))
    sd.rectangle((0, band_top, W, band_bot), fill=108)
    shade = shade.filter(ImageFilter.GaussianBlur(140))
    im = Image.composite(Image.new("RGB", (W, H), (0, 0, 0)), im, shade)
    d = ImageDraw.Draw(im)

    # Red series tag box: outer edges of the white glyphs match the title's outer gold glyph edges
    box_l = round(title_ink_left - pad_x)
    box_r = round(title_ink_right + pad_x)
    d.rounded_rectangle((box_l, round(box_top), box_r, round(box_bot)), 16, fill=RED)

    tag_ox = (title_ink_left + title_ink_right) / 2 - (tl + tr) / 2
    tag_oy = box_top + pad_top - tt
    draw_tracked(d, tag_pos, tag_ox, tag_oy, ft, WHITE)

    if two_line:
        ep_ox = (title_ink_left + title_ink_right) / 2 - (el + er) / 2
        ep_oy = box_top + pad_top + tag_ink_h + gap_tag_ep - et
        draw_tracked(d, ep_pos, ep_ox, ep_oy, fep, WHITE)

    # Gold title
    y_title_origin = title_top - title_rel_top
    for i, (l_text, x_draw, _, _, _, _) in enumerate(title_metrics):
        d.text(
            (x_draw, round(y_title_origin + i * line_step)),
            l_text,
            font=fb,
            fill=GOLD,
            stroke_width=title_stroke,
            stroke_fill=(0, 0, 0),
        )

    # White subtitle
    if sub:
        sub_x = round(W / 2 - (sl + sr) / 2)
        sub_y = round(sub_top - st)
        d.text((sub_x, sub_y), sub, font=fs, fill=WHITE, stroke_width=sub_stroke, stroke_fill=(0, 0, 0))

    out_dir = os.path.dirname(out)
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)
    im.save(out, quality=93)


if __name__ == "__main__":
    main(*sys.argv[1:])
