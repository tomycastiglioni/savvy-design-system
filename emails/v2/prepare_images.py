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

# 2: CIO in the middle, two team members at the sides (library portraits stand in until SWIM team photos exist)
cio = Image.open(os.path.join(HERE, "..", "assets", "anshul-sharma.png")).convert("RGB")
p13 = photo(13); p07 = photo(7)
f13 = face_square(p13, 700, 740, 640); f07 = face_square(p07, 960, 560, 560)
save(2, composite(COL[2],
    [(f07, 250, 250, 210), (f13, 950, 250, 210), (cio, 600, 215, 300)],
    [(600, 215, 205, "#C7BCA1", .55), (600, 215, 265, "#C7BCA1", .3), (250, 250, 140, "#C7BCA1", .4), (950, 250, 140, "#C7BCA1", .4), (60, 380, 120, "#C7BCA1", .25), (1140, 60, 130, "#C7BCA1", .25)]))

# 3: three Savvy advisors
adv = [Image.open(os.path.join(HERE, "..", "assets", f"advisor-{n}.png")).convert("RGB") for n in ("ed-wildermuth", "derek-williams", "steven-harp")]
save(3, composite(COL[3],
    [(adv[0], 330, 230, 230), (adv[1], 600, 210, 270), (adv[2], 870, 230, 230)],
    [(600, 210, 170, "#C7BCA1", .6), (600, 210, 230, "#C7BCA1", .3), (330, 230, 140, "#C7BCA1", .4), (870, 230, 140, "#C7BCA1", .4), (1150, 380, 120, "#C7BCA1", .25), (50, 60, 110, "#C7BCA1", .25)]))
print("ok")
