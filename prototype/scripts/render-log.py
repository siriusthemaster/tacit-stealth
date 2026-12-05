#!/usr/bin/env python3
"""Renders a demo transcript (runs/*.log) as a terminal style PNG: python3 scripts/render-log.py runs/x.log runs/terminal-x.png"""
import sys, re, textwrap, glob
from PIL import Image, ImageDraw, ImageFont
src, dst = sys.argv[1], sys.argv[2]
cands = glob.glob('/usr/share/fonts/**/DejaVuSansMono.ttf', recursive=True) + glob.glob('/usr/share/fonts/**/LiberationMono-Regular.ttf', recursive=True) + glob.glob('/usr/share/fonts/**/*Mono*Regular*.ttf', recursive=True)
font = ImageFont.truetype(cands[0], 15)
title = 'node ' + ('demo-chain-exit.mjs' if 'chain-exit' in src else 'demo-eth-pool.mjs  (PQ=1)') + '   on Sepolia'
lines = []
for raw in open(src, encoding='utf8').read().splitlines():
    if re.match(r'^\s+at ', raw): continue
    raw = raw.replace('\u2019', "'")
    for i, part in enumerate(textwrap.wrap(raw, 150, subsequent_indent='      ') or ['']): lines.append(part)
W, lh, pad = 1400, 21, 24
H = pad * 2 + 40 + lh * len(lines)
img = Image.new('RGB', (W, H), (18, 20, 24)); d = ImageDraw.Draw(img)
d.rectangle([0, 0, W, 34], fill=(40, 43, 50))
for i, c in enumerate([(255, 95, 86), (255, 189, 46), (39, 201, 63)]): d.ellipse([14 + i * 22, 11, 26 + i * 22, 23], fill=c)
d.text((90, 9), '$ ' + title, font=font, fill=(200, 200, 200))
y = 34 + pad
for l in lines:
    col = (220, 220, 220)
    s = l.strip()
    if s.startswith('ok'): col = (120, 220, 140)
    elif s.startswith('FAIL') or 'DEMO FAILED' in s: col = (255, 110, 110)
    elif s.startswith('*'): col = (140, 190, 255)
    elif s.startswith('('): col = (130, 130, 140)
    elif 'DEMO OK' in s or 'checks' in s: col = (255, 220, 120)
    d.text((pad, y), l, font=font, fill=col); y += lh
img.save(dst)
print(dst, img.size)
