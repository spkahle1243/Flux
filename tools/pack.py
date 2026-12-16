"""Turn painted PNGs into what the game downloads."""
import cv2, sys, os
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); tot = 0
for f in sorted(os.listdir(src)):
    if not f.endswith('.png'): continue
    a = cv2.imread(f'{src}/{f}', cv2.IMREAD_UNCHANGED); n = f[:-4]; cv2.imwrite(f'{out}/{n}.webp', a[..., :3], [cv2.IMWRITE_WEBP_QUALITY, 86]); cv2.imwrite(f'{out}/{n}.h.webp', a[..., 3], [cv2.IMWRITE_WEBP_QUALITY, 80]); tot += os.path.getsize(f'{out}/{n}.webp') + os.path.getsize(f'{out}/{n}.h.webp')
print(round(tot / 1e6, 2), 'MB')
