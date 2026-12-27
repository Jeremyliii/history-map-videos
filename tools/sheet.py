#!/usr/bin/env python3
"""Contact sheets from check frames: sheet.py DIR OUTPREFIX [cols=3] [rows=3] [w=640]"""
import sys, glob
from PIL import Image, ImageDraw, ImageFont
d, pre = sys.argv[1], sys.argv[2]
cols, rows, w = (int(x) for x in (sys.argv[3:6] + ['3', '3', '640'][len(sys.argv[3:6]):]))
files = sorted(glob.glob(d + '/*.jpg'))
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 20)
n = cols * rows
for s in range(0, len(files), n):
    ims = [Image.open(f) for f in files[s:s + n]]
    h = int(ims[0].height * w / ims[0].width)
    sheet = Image.new('RGB', (cols * w, rows * h), 'black')
    for i, (f, im) in enumerate(zip(files[s:s + n], ims)):
        im = im.resize((w, h)); x, y = (i % cols) * w, (i // cols) * h
        sheet.paste(im, (x, y)); dr = ImageDraw.Draw(sheet)
        dr.text((x + 6, y + 4), f.split('/')[-1][1:-4] + 's', fill='yellow', font=font, stroke_width=2, stroke_fill='black')
    sheet.save(f'{pre}{s // n:02d}.jpg', quality=88)
    print(f'{pre}{s // n:02d}.jpg')
