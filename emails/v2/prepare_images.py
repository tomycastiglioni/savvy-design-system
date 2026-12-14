#!/usr/bin/env python3
"""V2 header images: 1200x440 (600x220 @2x), the top edge fades into the header color so the native
header text block and the picture read as one piece. Photos come from the Savvy photography library
(set SAVVY_PHOTOS to that folder); composites (2, 3) are drawn here."""
import glob, os, sys
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(HERE, "assets")
PH = os.environ.get("SAVVY_PHOTOS") or sys.argv[1]
W, H = 1200, 440
BASE = {1: "#175242", 2: "#095972", 3: "#6B484D", 4: "#175242", 5: "#095972", 6: "#6B484D"}
def darken(h, k=0.55): return "#" + "".join(f"{round(int(h[i:i+2], 16) * k):02X}" for i in (1, 3, 5))
COL = {n: darken(v) for n, v in BASE.items()}   # image edge = bottom of the header gradient


def hexrgb(h): return tuple(int(h[i:i+2], 16) for i in (1, 3, 5))


def photo(num): return Image.open(glob.glob(f"{PH}/photo-{num:02d}-*")[0]).convert("RGB")


def fade_top(im, color, frac=0.4):
    """Blend the top `frac` of the picture from the solid header color into the photo (smoothstep)."""
    px = im.load(); c = hexrgb(color); n = int(im.height * frac)
    for y in range(n):
        t = y / n; a = 1 - (t * t * (3 - 2 * t))
        for x in range(im.width):
            r, g, b = px[x, y]
            px[x, y] = (round(r + (c[0]-r)*a), round(g + (c[1]-g)*a), round(b + (c[2]-b)*a))
    return im


def crop_banner(num, yfrac, color, xfrac=0.5, zoom=1.0):
    im = photo(num); w, h = im.size
    cw = w / zoom; ch = cw * H / W
    x0 = (w - cw) * xfrac; y0 = (h - ch) * yfrac
    out = im.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize((W, H), Image.LANCZOS)
    return out   # no gradient on the image: the photo meets the header color with a clean edge


def circle_crop(im, size):
    im = im.resize((size, size), Image.LANCZOS).convert("RGBA")
    m = Image.new("L", (size*4, size*4), 0); ImageDraw.Draw(m).ellipse((0, 0, size*4-1, size*4-1), fill=255)
    im.putalpha(m.resize((size, size), Image.LANCZOS)); return im


def face_square(im, cx, cy, side):
    return im.crop((int(cx-side/2), int(cy-side/2), int(cx+side/2), int(cy+side/2)))


def composite(color, people, rings):
    S = 2
    base = Image.new("RGB", (W*S, H*S), color)
    d = ImageDraw.Draw(base)
    for (cx, cy, r, c, a) in rings:   # thin brand circle motif, outlines only
        rr, gg, bb = hexrgb(c); br = hexrgb(color)
        col = tuple(round(br[i] + ((rr, gg, bb)[i]-br[i])*a) for i in range(3))
        d.ellipse(((cx-r)*S, (cy-r)*S, (cx+r)*S, (cy+r)*S), outline=col, width=3*S)
    base = base.convert("RGBA")
    for (img, cx, cy, size) in people:
        ph = circle_crop(img, size*S)
        base.alpha_composite(ph, (int((cx-size/2)*S), int((cy-size/2)*S)))
    return base.convert("RGB").resize((W, H), Image.LANCZOS)


def save(n, im): im.save(os.path.join(A, f"header-{n}.jpg"), quality=86, optimize=True, progressive=True)


# photo headers
save(1, crop_banner(3, 0.62, COL[1]))
save(4, crop_banner(11, 0.30, COL[4]))
save(5, crop_banner(57, 0.3, COL[5], xfrac=0.0, zoom=1.3))
save(6, crop_banner(66, 0.08, COL[6]))

# 2: CIO in the middle, the four SWIM team members around (real portraits), very subtle circle motif
tm = [Image.open(os.path.join(A, f"swim-team-{i}.png")).convert("RGB") for i in (1, 3, 4)]   # swim-team-2 (Paul) removed, no longer with the company
cio = Image.open(os.path.join(A, "swim-cio.png")).convert("RGB")
# orbits: four portraits of the same (smaller) size, each on its own concentric ring around the image center,
# alternating left/right at different angles so they read as bodies orbiting a common center
import math
CX, CY, SZ = 600, 205, 124
def orbit(r, deg): return (round(CX + r * math.cos(math.radians(deg))), round(CY + r * math.sin(math.radians(deg))))
placed = [(cio, 130, 205), (tm[0], 235, 25), (tm[1], 340, 158), (tm[2], 445, 352)]   # (image, ring radius, angle)
people = [(img, *orbit(r, a), SZ) for img, r, a in placed]
rings = [(CX, CY, 45, "#C7BCA1", .14)] + [(CX, CY, r, "#C7BCA1", al) for r, al in ((130, .30), (235, .26), (340, .24), (445, .22), (550, .14), (655, .09))]
save(2, composite(COL[2], people, rings))

# 3: an advisor working (library photo)
save(3, crop_banner(7, 0.35, COL[3]))
print("ok")
