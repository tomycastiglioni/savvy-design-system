#!/usr/bin/env python3
"""Nurture Series V2: more color, less white, native header (logo + text in HTML) over a full-bleed image.
Run prepare_images.py and render_icons.js first, then:  python3 build_v2.py   ->  nurture-N.html (N = 1..6)
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
SANS = "'Inter',Arial,Helvetica,sans-serif"

# ---- palette (all Savvy): light ecru page, tiles in ecru / vanilla / header-color tint, dark header color, golden yellow
PAGE, ECRU, VAN, YEL = "#EFE9DC", "#E4DCC9", "#FFF8F1", "#D79F32"
GREEN, TEAL, MAROON = "#175242", "#095972", "#6B484D"
GOLD, ECRU_MID = "#8E7E57", "#C7BCA1"
COLOR = {1: GREEN, 2: TEAL, 3: MAROON, 4: GREEN, 5: TEAL, 6: MAROON}


def mix(a, b, t):
    ca = [int(a[i:i+2], 16) for i in (1, 3, 5)]; cb = [int(b[i:i+2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(ca[i]*t + cb[i]*(1-t)):02X}" for i in range(3))


class Ctx:
    """Per-email colors."""
    def __init__(self, n):
        self.n = n; self.D = COLOR[n]; self.tint = mix(self.D, PAGE, 0.16); self.line_dark = mix("#FFFFFF", self.D, 0.18)

    def kind(self, k):
        D = self.D
        if k == "ecru":  return dict(bg=ECRU, cls="bg-ecru", h='class="t-ink" style="color:#000000;"', b='class="t-body" style="color:#404040;"', e='class="t-gold" style="color:#8E7E57;"', ic="g", hc="#000000", bc="#404040")
        if k == "van":   return dict(bg=VAN, cls="bg-van", h='class="t-ink" style="color:#000000;"', b='class="t-body" style="color:#404040;"', e='class="t-gold" style="color:#8E7E57;"', ic="g", hc="#000000", bc="#404040")
        if k == "tint":  return dict(bg=self.tint, cls="bg-tint", h='class="t-ink" style="color:#000000;"', b='class="t-body" style="color:#404040;"', e='class="t-gold" style="color:#8E7E57;"', ic="g", hc="#000000", bc="#404040")
        if k == "dark":  return dict(bg=D, cls="", h='style="color:#FFFFFF;"', b='style="color:#E3E8E5;"', e='style="color:#C7BCA1;"', ic="w", hc="#FFFFFF", bc="#E3E8E5")
        if k == "yel":   return dict(bg=YEL, cls="", h='style="color:#000000;"', b='style="color:#2F2410;"', e='style="color:#4A3A12;"', ic="k", hc="#000000", bc="#2F2410")
        raise KeyError(k)


# ---- small pieces -----------------------------------------------------------------------------
def style(extra): return f'style="{extra}"'


def fix(attr, extra):
    """Add extra CSS to an attr string like 'class="x" style="a;"'."""
    return attr[:-1] + extra + '"'


def txt(c, k, role, text, size, lh, weight=400, mt=0, extra=""):
    kd = c.kind(k)
    return f'<div {fix(kd[role], f"font-family:{SANS};font-size:{size}px;line-height:{lh}px;font-weight:{weight};margin-top:{mt}px;{extra}")}>{text}</div>'


def title(c, k, text, size=22, mt=0): return txt(c, k, "h", text, size, size + 6, 500, mt, "letter-spacing:-0.01em;")
def body(c, k, text, size=15, mt=8): return txt(c, k, "b", text, size, int(size * 1.6), 400, mt)
def eyb(c, k, text, mt=0): return txt(c, k, "e", text, 11, 12, 400, mt, "letter-spacing:0.08em;text-transform:uppercase;")


def icon(c, k, name, size=44, mb=20):
    v = c.kind(k)["ic"]
    return f'<img src="./assets/icon-{name}-{v}.png" width="{size}" height="{size}" alt="" style="display:block;width:{size}px;height:{size}px;margin-bottom:{mb}px;">'


def tile(c, k, inner, pad="28px", width=None, extra=""):
    kd = c.kind(k); w = f' width="{width}"' if width else ""; ws = f"width:{width}px;box-sizing:border-box;" if width else ""
    return f'<td class="stack {kd["cls"]}" bgcolor="{kd["bg"]}" valign="top"{w} style="{ws}background:{kd["bg"]};border-radius:16px;padding:{pad};{extra}">{inner}</td>'


GAP = '<td class="gap" width="8" style="width:8px;font-size:0;line-height:0;">&nbsp;</td>'


def row(tiles):
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;table-layout:fixed;"><tr>' + GAP.join(tiles) + '</tr></table>'


def spacer(h=8): return f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td height="{h}" style="height:{h}px;font-size:0;line-height:0;">&nbsp;</td></tr></table>'


def stack_rows(rows, gap=8):
    return spacer(gap).join(rows)


def btn(label, kind, compact=False):
    """kind: 'white' (on dark), 'outline-w', 'black' (on light/yellow), 'outline-k'."""
    base = f"display:inline-block;padding:14px 26px;font-family:{SANS};font-size:15px;font-weight:500;line-height:20px;letter-spacing:0.015em;border-radius:5px;"
    if kind == "white":     td, a = 'bgcolor="#FFFFFF" style="background:#FFFFFF;border-radius:5px;"', "color:#000000;"
    elif kind == "black":   td, a = 'bgcolor="#000000" style="background:#000000;border-radius:5px;"', "color:#FFFFFF;"
    elif kind == "outline-w": td, a = 'style="border:1px solid #FFFFFF;border-radius:5px;"', "color:#FFFFFF;padding:13px 25px;"
    else:                   td, a = 'style="border:1px solid #000000;border-radius:5px;"', "color:#000000;padding:13px 25px;"
    if compact: base = base.replace("padding:14px 26px;", "padding:14px 18px;").replace("font-size:15px", "font-size:14px").replace("letter-spacing:0.015em", "letter-spacing:0")
    return f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:12px;border-collapse:separate;"><tr><td {td}><a href="#" style="{base}{a}">{label}</a></td></tr></table>'


# ---- page structure -----------------------------------------------------------------------------
def head(n, subject, preheader):
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>Nurture Series V2 | Email {n}</title>
<!--
  SAVVY NURTURE SERIES V2, EMAIL {n}
  Subject: {subject}
  600px, table-based, inline styles. Header = native logo + text on a dark Savvy color, full-bleed image below.
  Dark mode: light surfaces switch to dark equivalents via prefers-color-scheme (Apple Mail, iOS, Outlook apps);
  Gmail applies its own inversion, which keeps the dark/yellow tiles and header as they are.
  Image URLs: replace ./assets/... with HubSpot file-manager URLs on upload. Generated by build_v2.py.
-->
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500&display=swap" rel="stylesheet">
<style>
  body {{ margin:0; padding:0; background:{PAGE}; -webkit-text-size-adjust:100%; }}
  table {{ border-collapse:collapse; }}
  img {{ border:0; display:block; }}
  a {{ text-decoration:none; }}
  .dm {{ display:none; max-height:0; overflow:hidden; }}
  @media only screen and (max-width:620px) {{
    .container {{ width:100% !important; }}
    .px {{ padding-left:20px !important; padding-right:20px !important; }}
    .hpx {{ padding-left:24px !important; padding-right:24px !important; }}
    .stack {{ display:block !important; width:100% !important; box-sizing:border-box; margin-bottom:8px; }}
    .gap {{ display:none !important; }}
    .h1 {{ font-size:34px !important; line-height:36px !important; }}
  }}
  @media (prefers-color-scheme: dark) {{
    .bg-page {{ background-color:#101412 !important; }}
    .bg-ecru {{ background-color:#1D2420 !important; }}
    .bg-van {{ background-color:#252C28 !important; }}
    .bg-tint {{ background-color:#1B2823 !important; }}
    .t-ink {{ color:#F3EFE6 !important; }}
    .t-body {{ color:#CFCABD !important; }}
    .t-gold {{ color:#C7BCA1 !important; }}
    .t-muted {{ color:#A9A59A !important; }}
    .line {{ border-color:#2E3631 !important; }}
    .lm {{ display:none !important; max-height:0 !important; }}
    .dm {{ display:block !important; max-height:none !important; }}
  }}
  [data-ogsc] .t-ink {{ color:#F3EFE6 !important; }} [data-ogsc] .t-body {{ color:#CFCABD !important; }} [data-ogsc] .t-gold {{ color:#C7BCA1 !important; }} [data-ogsc] .t-muted {{ color:#A9A59A !important; }}
  [data-ogsb] .bg-page {{ background-color:#101412 !important; }} [data-ogsb] .bg-ecru {{ background-color:#1D2420 !important; }} [data-ogsb] .bg-van {{ background-color:#252C28 !important; }} [data-ogsb] .bg-tint {{ background-color:#1B2823 !important; }}
</style>
</head>
<body class="bg-page" style="margin:0;padding:0;background:{PAGE};">

<!-- PREHEADER -->
<span style="display:none;visibility:hidden;opacity:0;height:0;width:0;font-size:1px;line-height:1px;color:{PAGE};max-height:0;overflow:hidden;">
  {preheader}
</span>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="bg-page" bgcolor="{PAGE}" style="background:{PAGE};">
<tr><td align="center" style="padding:0 0 32px;">

  <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;">
"""


def header(c, eyebrow_text, h1_html, sub, alt):
    D = c.D
    return f"""
    <!-- HEADER (native text on {D}) + full-bleed image -->
    <tr><td class="hpx" bgcolor="{D}" style="background:{D};padding:36px 40px 8px;">
      <img src="./assets/savvy-wordmark-white.png" width="92" alt="Savvy" style="width:92px;height:auto;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:44px;border-collapse:separate;"><tr><td style="border:1px solid #8FA39C;border-radius:999px;padding:7px 14px;font-family:{SANS};font-size:10px;line-height:11px;letter-spacing:0.08em;text-transform:uppercase;color:#C7BCA1;">{eyebrow_text}</td></tr></table>
      <h1 class="h1" style="margin:20px 0 0;font-family:{SANS};font-weight:300;font-size:42px;line-height:44px;letter-spacing:-0.04em;color:#FFFFFF;">{h1_html}</h1>
      <p style="margin:16px 0 0;font-family:{SANS};font-weight:300;font-size:17px;line-height:26px;color:#DDE5E1;">{sub}</p>
    </td></tr>
    <tr><td bgcolor="{D}" style="background:{D};padding:0;line-height:0;font-size:0;">
      <img src="./assets/header-{c.n}.jpg" width="600" alt="{alt}" style="width:100%;max-width:600px;height:auto;">
    </td></tr>
"""


def b(text): return f'<span style="font-weight:500;">{text}</span>'


def intro(paras):
    ps = [f'<p class="t-ink" style="margin:0 0 16px;color:#000000;">Hi there,</p>']
    for i, p_ in enumerate(paras):
        ps.append(f'<p class="t-ink" style="margin:0{" 0 16px" if i < len(paras)-1 else ""};color:#000000;">{p_}</p>')
    return f"""
    <tr><td class="px" style="padding:40px 28px 28px;font-family:{SANS};font-size:17px;line-height:27px;">
      {''.join(ps)}
    </td></tr>
"""


def area(inner, pt=0, pb=0):
    return f"""
    <tr><td class="px" style="padding:{pt}px 20px {pb}px;">
{inner}
    </td></tr>
"""


def section_head(c, eyebrow_text, headline=None):
    h = f'<div class="t-ink" style="margin-top:12px;font-family:{SANS};font-weight:300;font-size:30px;line-height:34px;letter-spacing:-0.02em;color:#000000;">{headline}</div>' if headline else ""
    return f'<div style="padding:36px 8px 16px;">{eyebrow_text and txt(c, "ecru", "e", eyebrow_text, 11, 12, 400, 0, "letter-spacing:0.08em;text-transform:uppercase;")}{h}</div>'


def footer(lead=None, notes=None):
    lead_html = lead or ""
    notes_html = "".join(f'<div class="t-muted" style="margin-top:12px;color:#4D4D4D;">{n}</div>' for n in (notes or []))
    return f"""
    <!-- FOOTER -->
    <tr><td class="px" align="center" style="padding:36px 28px 8px;font-family:{SANS};font-size:12px;line-height:19px;color:#4D4D4D;">
      <img class="lm" src="./assets/savvy-wordmark-black.png" width="88" alt="Savvy" style="width:88px;height:auto;margin:0 auto 22px;">
      <img class="dm" src="./assets/savvy-wordmark-white.png" width="88" alt="Savvy" style="width:88px;height:auto;margin:0 auto 22px;">
      <div class="t-muted" style="color:#4D4D4D;">{lead_html}</div>
      <div class="t-muted" style="margin-top:14px;color:#4D4D4D;">Savvy Wealth, 41 East 11th Street, New York, NY 10003, United States</div>
      <div class="t-muted" style="margin-top:6px;color:#4D4D4D;"><a href="#" class="t-muted" style="color:#4D4D4D;text-decoration:underline;">Unsubscribe</a> &nbsp;·&nbsp; <a href="#" class="t-muted" style="color:#4D4D4D;text-decoration:underline;">Manage preferences</a></div>
      {notes_html}
    </td></tr>

  </table>
</td></tr>
</table>
</body>
</html>
"""


def lnk(text): return f'<a href="#" class="t-muted" style="color:#4D4D4D;text-decoration:underline;">{text}</a>'
CHOOSE = lnk("Not the right time? Choose when to hear from us")
DISCL = ["[Standard Savvy email disclosure]", "[SWIM disclosure]"]


def finish(n, subject, preheader, c, hdr, middle, lead, notes=None):
    html = head(n, subject, preheader) + hdr + middle + footer(lead, notes)
    open(os.path.join(HERE, f"nurture-{n}.html"), "w").write(html)


def cta_tile(c, k, eyebrow_text, headline, text, buttons):
    kd = c.kind(k)
    bt = "".join(btn(l, bk) for l, bk in buttons)
    inner = (eyb(c, k, eyebrow_text) if eyebrow_text else "") + \
        f'<div {fix(kd["h"], f"font-family:{SANS};font-weight:300;font-size:32px;line-height:35px;letter-spacing:-0.02em;margin-top:{16 if eyebrow_text else 0}px;")}>{headline}</div>' + \
        body(c, k, text, 16, 14) + f'<div style="margin-top:12px;">{bt}</div>'
    return row([tile(c, k, inner, "40px 32px")])


def person_tile(c, k, img, name, role, quote, alt):
    kd = c.kind(k)
    inner = (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
             f'<td class="stack" width="96" valign="top" style="width:96px;padding-right:20px;"><img src="./assets/{img}" width="76" height="76" alt="{alt}" style="width:76px;height:76px;border-radius:50%;"></td>'
             f'<td class="stack" valign="top">'
             f'<div {fix(kd["h"], f"font-family:{SANS};font-weight:300;font-size:19px;line-height:29px;letter-spacing:-0.01em;")}>&ldquo;{quote}&rdquo;</div>'
             f'<div {fix(kd["h"], f"font-family:{SANS};font-weight:500;font-size:15px;line-height:20px;margin-top:16px;")}>{name}</div>'
             f'<div {fix(kd["e"], f"font-family:{SANS};font-size:14px;line-height:20px;margin-top:2px;")}>{role}</div>'
             f'</td></tr></table>')
    return row([tile(c, k, inner, "28px")])


def sign_off(c):
    return f'<div class="t-ink" style="padding:36px 8px 0;font-family:{SANS};font-size:16px;line-height:25px;color:#000000;">[Sign-off pending approval],<br>The SWIM team</div>'


# ============================================================================================ EMAILS
# ---- 1 ----------------------------------------------------------------------------------------
c = Ctx(1)
hdr = header(c, "Savvy Investment Management", f"Meet {b('SWIM')}", "Day-to-day investment management, so you can focus on clients.",
             "Advisors and the SWIM team working side by side in the Savvy office.")
who = ""
for lab, who_ in [("Client conversations", "You"), ("Planning", "You"), ("New relationships", "You"), ("Portfolio management", "SWIM team"), ("Ongoing management", "SWIM team")]:
    chip = (f'<td align="right" style="padding:9px 0;border-top:1px solid {c.line_dark};"><span style="display:inline-block;padding:3px 8px;border-radius:4px;background:{ECRU};color:{GREEN};font-size:11px;line-height:13px;font-weight:500;">You</span></td>' if who_ == "You"
            else f'<td align="right" style="padding:9px 0;border-top:1px solid {c.line_dark};"><span style="display:inline-block;padding:3px 8px;border-radius:4px;background:{TEAL};color:#FFFFFF;font-size:11px;line-height:13px;font-weight:500;">SWIM team</span></td>')
    who += f'<tr><td style="padding:9px 0;border-top:1px solid {c.line_dark};font-size:14px;line-height:18px;color:#FFFFFF;">{lab}</td>{chip}</tr>'
who_tile = (eyb(c, "dark", "Who handles what") +
            f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;font-family:{SANS};">{who}</table>' +
            f'<div style="margin-top:10px;font-family:{SANS};font-size:11px;line-height:14px;color:#9FB5AE;">Illustrative</div>')
mid = intro(["SWIM, Savvy Wealth Investment Management, is Savvy&rsquo;s in-house investment management offering. It brings CIO-designed, tax-aware portfolios and ongoing management to your clients. With a well-rounded range of investment solutions, you can manage all of your clients&rsquo; accounts in one place.",
             "You choose which clients to enroll, and when. Your clients stay your clients while we handle the portfolio work behind the scenes."])
r1 = row([tile(c, "van", icon(c, "van", "clock") + title(c, "van", "Time back for what matters") + body(c, "van", "The SWIM team handles day-to-day investment management for the clients you enroll. That gives you hours back for planning conversations, new relationships, and growing your practice."), width=276),
          tile(c, "ecru", icon(c, "ecru", "globe") + title(c, "ecru", "Investment strategies that fit your clients&rsquo; goals") + body(c, "ecru", "Your clients get access to investment strategies matched to their financial goals, designed by our CIO and managed on an ongoing basis. You deliver quality financial tools without the time that goes into building them yourself."), width=276)])
r2 = row([tile(c, "tint", icon(c, "tint", "circles") + title(c, "tint", "One place, full picture") + body(c, "tint", "All of your clients&rsquo; accounts stay in one place, so you can see and manage the whole practice together. You stay in the driver&rsquo;s seat of every client relationship."), width=276),
          tile(c, "dark", who_tile, width=276)])
r3 = cta_tile(c, "yel", "How to get started", "See how our CIO approaches investing", "See which strategies could fit your clients. Take a look whenever you have a few minutes, and you choose when to enroll.", [("Explore investment research", "black"), ("Learn about our strategies", "outline-k")])
cio = row([tile(c, "tint", f'<img src="./assets/anshul-sharma.png" width="132" height="132" alt="Anshul Sharma" style="width:132px;height:132px;border-radius:50%;margin:0 auto;">', "32px", width=200, extra="vertical-align:middle;"),
           tile(c, "ecru", eyb(c, "ecru", "From the CIO") + title(c, "ecru", "Anshul Sharma", 22, 10) + txt(c, "ecru", "e", "Chief Investment Officer, Savvy Wealth", 14, 20, 400, 2) + body(c, "ecru", "Anshul leads Savvy&rsquo;s investment strategy, portfolio design, and platform innovation. Before joining Savvy, he spent nearly two decades at Bank of America, including as Head of Alternative Investment Strategy.", 14, 12), "28px")])
mid += area(stack_rows([r1, r2, r3, cio]))
finish(1, "Day-to-day investment management, so you can focus on clients", "SWIM is Savvy's in-house investment management. You choose which clients to enroll, and when.", c, hdr, mid, CHOOSE)

# ---- 2 ----------------------------------------------------------------------------------------
c = Ctx(2)
hdr = header(c, "Meet the team", f"The people behind {b('SWIM')}", "A quick introduction to the team behind your clients&rsquo; portfolios.",
             "Anshul Sharma, Savvy's Chief Investment Officer, with SWIM team members.")
mid = intro(["When you consider a new investment solution for your clients, it helps to know who is behind it. Here is a quick introduction to the SWIM team."])
r1 = row([tile(c, "van", icon(c, "van", "orbit") + title(c, "van", "Guided by our CIO") + body(c, "van", "Anshul Sharma, our Chief Investment Officer, leads Savvy&rsquo;s investment strategy and portfolio design. SWIM portfolios are designed in-house by our own team."), width=276),
          tile(c, "ecru", icon(c, "ecru", "pair") + title(c, "ecru", "A team that works alongside you") + body(c, "ecru", "The SWIM team manages the portfolios for the clients you choose to enroll, and reviews portfolios you send in. You decide which clients to enroll, and when."), width=276)])
r2 = row([tile(c, "yel", icon(c, "yel", "chain") + title(c, "yel", "Questions welcome") + body(c, "yel", "If you want to talk through a strategy before deciding anything, the SWIM team is glad to help."), "28px 28px 32px")])
spot = []
for _ in range(3):
    ph = f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr><td bgcolor="{ECRU}" class="bg-ecru" style="background:{ECRU};border-radius:12px;height:132px;font-size:0;line-height:0;">&nbsp;</td></tr></table>'
    spot.append(tile(c, "van", ph + title(c, "van", "[Team member name]", 16, 16) + txt(c, "van", "e", "[Title]", 13, 18, 400, 2) + body(c, "van", "[One-line bio, confirmed by that person and the SWIM team]", 13, 8), "14px 14px 20px", width=181))
team = row(spot)
cta = cta_tile(c, "dark", "Your next step", "Want to talk it through?", "Book time with the SWIM team to ask questions before you decide anything, or get to know the team first.", [("Chat with the SWIM team", "white"), ("Get to know the SWIM team", "outline-w")])
cio = row([tile(c, "tint", f'<img src="./assets/anshul-sharma.png" width="132" height="132" alt="Anshul Sharma" style="width:132px;height:132px;border-radius:50%;margin:0 auto;">', "32px", width=200, extra="vertical-align:middle;"),
           tile(c, "ecru", eyb(c, "ecru", "From the CIO") + title(c, "ecru", "Anshul Sharma", 22, 10) + txt(c, "ecru", "e", "Chief Investment Officer, Savvy Wealth", 14, 20, 400, 2) + body(c, "ecru", "Anshul leads Savvy&rsquo;s investment strategy, portfolio design, and platform innovation. Before joining Savvy, he spent nearly two decades at Bank of America, including as Head of Alternative Investment Strategy.", 14, 12), "28px")])
mid += area(stack_rows([r1, r2]))
mid += area(section_head(c, "The SWIM team") + team, 0, 0)
mid += area(stack_rows([cta, cio]), 8, 0) + f'<tr><td class="px" style="padding:0 20px;">{sign_off(c)}</td></tr>'
finish(2, "Meet the people behind SWIM", "A quick introduction to the team behind your clients' portfolios.", c, hdr, mid, CHOOSE, DISCL)

# ---- 3 ----------------------------------------------------------------------------------------
c = Ctx(3)
hdr = header(c, "What you get", f"What SWIM gives<br>your {b('practice')}", "The benefits behind the numbers.", "Three Savvy advisors who have enrolled clients in SWIM.")
mid = intro(["A quick look at how advisors across Savvy use SWIM today."])


def stat(k, num, label):
    kd = c.kind(k)
    return tile(c, k, f'<div {fix(kd["h"], f"font-family:{SANS};font-weight:300;font-size:56px;line-height:58px;letter-spacing:-0.04em;")}>{num}</div>' + body(c, k, label, 15, 10), "28px", width=276)


s1 = row([stat("dark", "75%", "of Savvy advisors have enrolled clients in SWIM"), stat("yel", "$4.6B", "in client assets enrolled in SWIM")])
s2 = row([stat("ecru", "9 hrs", "a week back, on average, reported by advisors who outsource investment management"), stat("tint", "12", "strategies, on average, in each SWIM advisor&rsquo;s practice, all managed by the SWIM team")])
foot = f'<div class="t-muted" style="padding:20px 8px 0;font-family:{SANS};font-size:12px;line-height:19px;color:#4D4D4D;">Savvy figures are internal data as of November 2026. 9 hours a week: AssetMark / 8 Acre Perspective, &ldquo;The Impact of Outsourcing,&rdquo; 697 advisors surveyed January to March 2024. Not specific to Savvy advisors.</div>'
quotes = stack_rows([
    person_tile(c, "dark", "advisor-ed-wildermuth.png", "Ed Wildermuth", "Senior Financial Planner, Mosaic Wealth Advisors", "It&rsquo;s really given me a lot more time back. It&rsquo;s been amazing to take the portfolio manager hat off, give it to the SWIM team, and really give myself back a lot of time to focus in those client meetings.", "Ed Wildermuth"),
    person_tile(c, "van", "advisor-derek-williams.png", "Derek Williams", "Co-Founder, True Harvest Private Wealth", "The financial models that we have through SWIM allow us to align clients&rsquo; risk tolerance and allocate correctly to a portfolio built out that the Savvy team has created, and they&rsquo;re constantly improving it.", "Derek Williams"),
    person_tile(c, "yel", "advisor-steven-harp.png", "Steven Harp", "Founder and CEO, Colorado Wealth Group", "It&rsquo;s a way for us to almost subcontract that piece of the business so we aren&rsquo;t the ones having to day trade, and we could focus on our client. Our clients are benefiting greatly because the performance speaks for itself.", "Steven Harp")])
cta = cta_tile(c, "dark", None, "Ready to see it with your own clients?", "Choose a household you would like the SWIM team to review. You pick the client and the timing.", [("Review a household today", "white"), ("See why advisors enroll", "outline-w")])
mid += area(stack_rows([s1, s2]))
mid += area(foot)
mid += area(section_head(c, "From advisors on Savvy", "Hear from advisors who have enrolled clients in SWIM, in their own words.") + quotes, 0, 0)
mid += area(cta, 8, 0)
finish(3, "Here is what advisors get back when they enroll clients in SWIM", "75% of Savvy advisors have enrolled clients in SWIM. Here is what they get back.", c, hdr, mid,
       'Busy right now? That is okay. Let us know when to check back in<br>so SWIM stays on your radar without the extra emails.<br>' + lnk("Choose when we check back"))

# ---- 4 ----------------------------------------------------------------------------------------
c = Ctx(4)
hdr = header(c, "Strategies", f"The strategies behind {b('SWIM')}", "A closer look at three of the strategies you can offer.", "Advisors reviewing portfolios together at a table.")
mid = intro(["SWIM gives you a range of investment strategies to match to your clients. Here is a closer look at 3 of them, including our newest, Savvy Fixed Income."])


def strategy(k, icon_name, name, desc, you, clients, new=False):
    kd = c.kind(k)
    tag = '<span style="display:inline-block;margin-left:10px;padding:4px 8px;background:#FFFFFF;border-radius:3px;font-size:10px;line-height:11px;font-weight:500;letter-spacing:0.08em;text-transform:uppercase;color:#175242;vertical-align:4px;">New</span>' if new else ""
    top = (f'<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td valign="middle" style="padding-right:16px;"><img src="./assets/icon-{icon_name}-{kd["ic"]}.png" width="44" height="44" alt="" style="width:44px;height:44px;"></td>'
           f'<td valign="middle"><div {fix(kd["h"], f"font-family:{SANS};font-weight:500;font-size:22px;line-height:28px;letter-spacing:-0.01em;")}>{name}{tag}</div></td></tr></table>')
    cols = (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:20px;"><tr>'
            f'<td class="stack" width="50%" valign="top" style="padding-right:12px;">{eyb(c, k, "For you")}{body(c, k, you, 15, 8)}</td>'
            f'<td class="stack" width="50%" valign="top" style="padding-left:12px;">{eyb(c, k, "For your clients")}{body(c, k, clients, 15, 8)}</td></tr></table>')
    return row([tile(c, k, top + body(c, k, desc, 16, 16) + cols, "28px")])


strats = stack_rows([
    strategy("van", "concentric", "Savvy Total Portfolios", "Actively managed portfolios from our investment team, led by our CIO.", "The SWIM team handles day-to-day management, so you spend less time on portfolio upkeep.", "A professionally managed portfolio, designed by an in-house team and managed on an ongoing basis."),
    strategy("ecru", "globe", "Direct Indexing", "Lets a client hold the individual stocks of an index instead of a fund.", "A way to offer more personalized portfolios without building them yourself.", "A portfolio that can reflect their preferences."),
    strategy("dark", "layers", "Savvy Fixed Income", "Our newest strategy, built for the fixed income part of a client&rsquo;s portfolio.", "The SWIM team manages the bond allocation, so you don&rsquo;t have to build and maintain it yourself.", "A professionally managed fixed income allocation that fits alongside the rest of their portfolio.", True)])
cta = cta_tile(c, "yel", None, "Ready to see one in action?", "You can submit a portfolio review task any time.", [("See all SWIM strategies", "black")])
mid += area(stack_rows([strats, cta]))
mid += f'<tr><td class="px" style="padding:0 20px;">{sign_off(c)}</td></tr>'
finish(4, "The strategies behind SWIM", "A closer look at 3 SWIM strategies, including our newest, Savvy Fixed Income.", c, hdr, mid, CHOOSE, DISCL)

# ---- 5 ----------------------------------------------------------------------------------------
c = Ctx(5)
hdr = header(c, "Straight answers", f"Questions advisors<br>ask about {b('SWIM')}", "Time, taxes, and how SWIM fits your approach.", "Two advisors in conversation at an outdoor table.")
mid = intro(["Advisors tell us the same few things come up when they think about SWIM. Here are straight answers."])
q1 = tile(c, "van", icon(c, "van", "clock") + title(c, "van", "Will I get more time with my clients?") + body(c, "van", "Yes. The SWIM team takes over the back-office work of investment management, like research, rebalancing, and trading, so you have more time for client conversations. You still choose which clients to enroll and when, and your clients stay your clients."), width=276)
q2 = tile(c, "ecru", icon(c, "ecru", "transfer") + title(c, "ecru", "What about taxes when I move a client?") + body(c, "ecru", "SWIM portfolios are tax-aware. Moving a client into a new portfolio can have tax implications, so before you decide, the SWIM team can prepare a transition analysis that shows what a move would involve.") + btn("Request a transition analysis", "black", True), width=276)
q3 = row([tile(c, "yel", icon(c, "yel", "circles") + title(c, "yel", "Can I still use my own approach for some clients?") + body(c, "yel", "Yes. You decide client by client. SWIM sits alongside how you manage other clients today, and advisor custom models are available when a client needs a more tailored approach."), "28px 28px 32px")])
steps = row([tile(c, "dark", eyb(c, "dark", "Step 1") + title(c, "dark", "You submit a request", 20, 14) + body(c, "dark", "Choose the clients you want to enroll and submit your enrollment request.", 15, 8), "24px", width=181),
             tile(c, "ecru", eyb(c, "ecru", "Step 2") + title(c, "ecru", "We handle the setup", 20, 14) + body(c, "ecru", "The SWIM team handles the implementation for each client you enroll.", 15, 8), "24px", width=182),
             tile(c, "van", eyb(c, "van", "Step 3") + title(c, "van", "We manage day to day", 20, 14) + body(c, "van", "Research, rebalancing, and trading continue with the SWIM team.", 15, 8), "24px", width=181)])
cta = cta_tile(c, "dark", "Your next step", "We&rsquo;re here when you&rsquo;re ready", "Have a question about taxes, timing, or how SWIM fits with your approach? The SWIM team can walk you through it.", [("Talk to the SWIM team", "white")])
mid += area(stack_rows([row([q1, q2]), q3]))
mid += area(section_head(c, "The process", "What happens after you enroll") + steps, 0, 0)
mid += area(cta, 8, 0)
finish(5, "Questions advisors ask before enrolling clients in SWIM", "Time, taxes, and how SWIM fits your approach. Straight answers from the SWIM team.", c, hdr, mid,
       "Busy right now? That&rsquo;s okay. Choose when we check back,<br>and we&rsquo;ll pause these emails until then.<br>" + lnk("Choose when we check back"))

# ---- 6 ----------------------------------------------------------------------------------------
c = Ctx(6)
hdr = header(c, "Quick check-in", f"What would help<br>you {b('get started?')}", "Pick a next step, or tell us when to check back.", "Two advisors walking and talking on a city street.")
mid = intro(["You&rsquo;ve been part of Savvy for a few months now, and we wanted to check in on your investment management experience.",
             "Every advisor&rsquo;s path to SWIM is unique. Some start with a few clients, some enroll in bulk during their transition, and others take their time. We&rsquo;d like to know where we can help you most."])


def option(k, t, d):
    kd = c.kind(k)
    arrow = f'<img src="./assets/icon-arrow-{kd["ic"]}.png" width="32" height="32" alt="" style="display:block;width:32px;height:32px;margin-top:24px;">'
    return tile(c, k, f'<a href="#" style="text-decoration:none;">{title(c, k, t, 21)}</a>' + body(c, k, d, 15, 10) + arrow, "28px", width=276)


o1 = row([option("dark", "Help me find investment opportunities for my clients", "The SWIM team reviews your book and suggests which households to start with."),
          option("yel", "Send me materials to talk to my clients", "Get the client conversation toolkit, with explainers and answers to common client questions.")])
o2 = row([option("van", "Connect me with an advisor using SWIM", "Hear from an advisor who has already enrolled clients and ask what it was like."),
          option("ecru", "Set up a call with the SWIM team", "Talk through your questions, your timing, or anything else on your mind.")])
cta = cta_tile(c, "dark", "Your next step", "Ready for a closer look?", "Submit a portfolio review task in your dashboard, and the SWIM team will send you a report.", [("Submit a portfolio review task", "white")])
mid += area(section_head(c, "What would help most?") + stack_rows([o1, o2]), 0, 0)
mid += area(cta, 8, 0)
finish(6, "A quick check-in on SWIM", "You've been part of Savvy for a few months. Tell us where we can help most.", c, hdr, mid, None)
print("built V2 emails 1-6")
