"""Draws the town plan: ground, river, streets, houses by ward, landmarks. python tools/plan.py plan.json out.png"""
import json, sys, math
from PIL import Image, ImageDraw, ImageFont
import numpy as np
P = json.load(open(sys.argv[1])); S = 2.2; X0, Z0, X1, Z1 = -290, -270, 320, 240; W, H = int((X1 - X0) * S), int((Z1 - Z0) * S)
tx = lambda x, z: ((x - X0) * S, (z - Z0) * S)
X, Z, h = np.array(P['X']), np.array(P['Z']), np.array(P['h']).reshape(len(P['Z']), len(P['X']))
gx = np.linspace(X0, X1, W // 2); gz = np.linspace(Z0, Z1, H // 2); hi = np.array([[np.interp(x, X, h[j]) for x in gx] for j in range(len(Z))]); hh = np.array([np.interp(gz, Z, hi[:, i]) for i in range(len(gx))]).T
dx = np.gradient(hh, axis=1); dz = np.gradient(hh, axis=0); shade = np.clip(.75 + (-dx * .6 - dz * .4) * .35, .35, 1.15); band = (np.floor(hh / 4) % 2) * .03
base = np.stack([.86 * shade + band, .88 * shade + band, .9 * shade + band], -1); img = Image.fromarray((np.clip(base, 0, 1) * 255).astype(np.uint8)).resize((W, H)); d = ImageDraw.Draw(img, 'RGBA')
for x, z in P['trees']:
    if X0 < x < X1 and Z0 < z < Z1: a, b = tx(x, z); d.ellipse([a - 3, b - 3, a + 3, b + 3], fill=(48, 70, 60, 200))
riv = lambda z: -6 + 26 * math.sin(z * .0047 + .6) + 9 * math.sin(z * .013 + 2)
d.line([tx(riv(z) + o, z) for o in (0,) for z in range(Z0, Z1, 4)], fill=(150, 190, 205), width=int(36 * S))
for name, w, pts in P['streets']: d.line([tx(*p) for p in pts], fill=(150, 135, 115, 255), width=max(2, int(w * S)), joint='curve')
C = dict(hill=(150, 70, 55), quay=(90, 95, 110), west=(120, 105, 80), ice=(110, 160, 185))
for x, z, yaw, w, dd, ward, ruin, up in P['houses']:
    c, s = math.cos(yaw), math.sin(yaw); pts = [tx(x + a * w / 2 * c + b * dd / 2 * s, z - a * w / 2 * s + b * dd / 2 * c) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; col = C[ward]; d.polygon(pts, fill=col + ((120,) if ruin else (255,)), outline=(30, 25, 20))
for wl in P['walls']: a, b = tx(wl['x'], wl['z']); d.ellipse([a - 4, b - 4, a + 4, b + 4], fill=(70, 60, 50))
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22) if __import__('os').path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf') else None
for p in P['pois']:
    a, b = tx(p['x'], p['z']); d.ellipse([a - 7, b - 7, a + 7, b + 7], fill=(200, 40, 30), outline='white', width=2); d.text((a + 10, b - 12), p['name'], fill=(25, 20, 18), font=f, stroke_width=3, stroke_fill=(245, 245, 240))
img.save(sys.argv[2]); print(len(P['houses']), 'houses', sum(h[6] for h in P['houses']), 'ruins', P['tries'], 'tries')
