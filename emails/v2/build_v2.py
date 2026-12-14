#!/usr/bin/env python3
"""Nurture Series V2 (rev 2): light mode only, calm palette (light ecru + one dark Savvy color per email),
few blocks, generous spacing, small corner radius, native header (logo + text) over a full-bleed image.
Run prepare_images.py and render_icons.js first, then:  python3 build_v2.py   ->  nurture-N.html (N = 1..6)
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
SANS = "'Inter',Arial,Helvetica,sans-serif"

PAGE, ECRU, HAIR = "#F1ECE0", "#E6DFCD", "#D6CDB8"      # light ecru page, slightly deeper ecru block, hairlines
GREEN, TEAL, MAROON = "#175242", "#095972", "#6B484D"   # one dark color per email (header, CTA, key numbers)
INK, BODY, GOLD, MUTED = "#000000", "#404040", "#8E7E57", "#4D4D4D"
COLOR = {1: GREEN, 2: TEAL, 3: MAROON, 4: GREEN, 5: TEAL, 6: MAROON}
R = 6          # corner radius
SEC = 64       # vertical space between sections


def mix(a, b, t):
    ca = [int(a[i:i+2], 16) for i in (1, 3, 5)]; cb = [int(b[i:i+2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(ca[i]*t + cb[i]*(1-t)):02X}" for i in range(3))


class Ctx:
    def __init__(self, n): self.n = n; self.D = COLOR[n]; self.Dd = mix(self.D, "#000000", 0.55)


# ---- text helpers ------------------------------------------------------------------------------
def t(text, size, lh, color=INK, weight=400, mt=0, extra=""):
    return f'<div style="font-family:{SANS};font-size:{size}px;line-height:{lh}px;font-weight:{weight};color:{color};margin-top:{mt}px;{extra}">{text}</div>'


def eyb(text, color=GOLD, mt=0): return t(text, 11, 12, color, 400, mt, "letter-spacing:0.08em;text-transform:uppercase;")
def title(text, size=20, mt=0, color=INK): return t(text, size, size + 6, color, 500, mt, "letter-spacing:-0.01em;")
def para(text, size=15, mt=8, color=BODY): return t(text, size, int(size * 1.6), color, 400, mt)
def bold(text): return text   # no bold in headlines: one weight (Light) throughout


def icon(name, color="g", size=40, mb=18):
    return f'<img src="./assets/icon-{name}-{color}.png" width="{size}" height="{size}" alt="" style="display:block;width:{size}px;height:{size}px;margin-bottom:{mb}px;">'


def spacer(h): return f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td height="{h}" style="height:{h}px;font-size:0;line-height:0;">&nbsp;</td></tr></table>'
def stack_rows(blocks, gap=SEC): return spacer(gap).join(blocks)


# ---- blocks ------------------------------------------------------------------------------------
def tile(inner, bg, pad="36px"):
    return (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr>'
            f'<td bgcolor="{bg}" style="background:{bg};border-radius:{R}px;padding:{pad};">{inner}</td></tr></table>')


def grid(cells, widths, gap=16, fixed=True):
    gap_td = f'<td class="gap" width="{gap}" style="width:{gap}px;font-size:0;line-height:0;">&nbsp;</td>'
    tds = [f'<td class="stack" width="{w}" valign="top" style="width:{w}px;box-sizing:border-box;">{c}</td>' for c, w in zip(cells, widths)]
    return f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="table-layout:fixed;"><tr>{gap_td.join(tds)}</tr></table>'


def tiles_row(inners, widths=(252, 252), gap=16, bg=ECRU):
    """Row of equal-height blocks (td-level background, small radius)."""
    gap_td = f'<td class="gap" width="{gap}" style="width:{gap}px;font-size:0;line-height:0;">&nbsp;</td>'
    tds = [f'<td class="stack tilecell" width="{w}" valign="top" bgcolor="{bg}" style="width:{w}px;box-sizing:border-box;background:{bg};border-radius:{R}px;padding:28px;">{i}</td>' for i, w in zip(inners, widths)]
    return f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;table-layout:fixed;"><tr>{gap_td.join(tds)}</tr></table>'


def col(inner, rule=True):
    """Unboxed column: hairline on top, content below."""
    bt = f"border-top:1px solid {HAIR};" if rule else ""
    return f'<div style="{bt}padding:24px 0 8px;">{inner}</div>'


def list_row(icon_name, heading, body_html, last=False):
    """Unboxed row: icon left, text right, hairline above."""
    return (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid {HAIR};"><tr>'
            f'<td width="72" valign="top" style="width:72px;padding:32px 0 {8 if last else 32}px;"><img src="./assets/icon-{icon_name}-g.png" width="44" height="44" alt="" style="width:44px;height:44px;"></td>'
            f'<td valign="top" style="padding:32px 0 {8 if last else 32}px;">{heading}{body_html}</td></tr></table>')


def btn(label, kind, compact=False):
    base = f"display:inline-block;padding:14px 26px;font-family:{SANS};font-size:15px;font-weight:500;line-height:20px;letter-spacing:0.015em;border-radius:5px;"
    if compact: base = base.replace("padding:14px 26px;", "padding:14px 18px;").replace("font-size:15px", "font-size:14px").replace("letter-spacing:0.015em", "letter-spacing:0")
    if kind == "white":       td, a = 'bgcolor="#FFFFFF" style="background:#FFFFFF;border-radius:5px;"', "color:#000000;"
    elif kind == "black":     td, a = 'bgcolor="#000000" style="background:#000000;border-radius:5px;"', "color:#FFFFFF;"
    elif kind == "outline-w": td, a = 'style="border:1px solid #FFFFFF;border-radius:5px;"', "color:#FFFFFF;padding:13px 25px;"
    else:                     td, a = 'style="border:1px solid #000000;border-radius:5px;"', "color:#000000;padding:13px 25px;"
    return f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:12px;border-collapse:separate;"><tr><td {td}><a href="#" style="{base}{a}">{label}</a></td></tr></table>'


def cta(c, eyebrow_text, headline, text, buttons):
    btns = "".join(btn(l, k) for l, k in buttons)
    inner = ((eyb(eyebrow_text, "#C7BCA1") if eyebrow_text else "") +
             t(headline, 32, 36, "#FFFFFF", 300, 16 if eyebrow_text else 0, "letter-spacing:-0.02em;") +
             para(text, 16, 14, "#E3E8E5") + f'<div style="margin-top:12px;">{btns}</div>')
    return tile(inner, c.D, "44px 36px")


def cio_tile():
    """One block: photo bleeds to the left, top and bottom edges of the block; text on the right."""
    text = (eyb("From the CIO") + title("Anshul Sharma", 22, 12) + t("Chief Investment Officer, Savvy Wealth", 14, 20, GOLD, 400, 2) +
            para("Anshul leads Savvy&rsquo;s investment strategy, portfolio design, and platform innovation. Before joining Savvy, he spent nearly two decades at Bank of America, including as Head of Alternative Investment Strategy.", 14, 12))
    img = f'<img src="./assets/anshul-portrait.jpg" width="180" height="290" alt="Anshul Sharma" style="display:block;width:180px;height:290px;border-radius:{R}px 0 0 {R}px;">'
    return (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr>'
            f'<td width="180" valign="top" bgcolor="{ECRU}" style="width:180px;background:{ECRU};border-radius:{R}px 0 0 {R}px;padding:0;line-height:0;font-size:0;">{img}</td>'
            f'<td valign="middle" bgcolor="{ECRU}" style="background:{ECRU};border-radius:0 {R}px {R}px 0;padding:28px 32px 28px 32px;">{text}</td></tr></table>')


def sign_off(): return t("[Sign-off pending approval],<br>The SWIM team", 16, 25, INK)


# ---- page structure ------------------------------------------------------------------------------
def head(n, subject, preheader):
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light only">
<title>Nurture Series V2 | Email {n}</title>
<!--
  SAVVY NURTURE SERIES V2, EMAIL {n}
  Subject: {subject}
  600px, table-based, inline styles. Light mode only. Header = native logo + text on a dark Savvy color, full-bleed image below.
  Image URLs: replace ./assets/... with HubSpot file-manager URLs on upload. Generated by build_v2.py.
-->
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500&display=swap" rel="stylesheet">
<style>
  :root {{ color-scheme: light only; supported-color-schemes: light; }}
  body {{ margin:0; padding:0; background:{PAGE}; -webkit-text-size-adjust:100%; }}
  table {{ border-collapse:collapse; }}
  img {{ border:0; display:block; }}
  a {{ text-decoration:none; }}
  @media only screen and (max-width:620px) {{
    .container {{ width:100% !important; }}
    .px {{ padding-left:20px !important; padding-right:20px !important; }}
    .hpx {{ padding-left:24px !important; padding-right:24px !important; }}
    .stack {{ display:block !important; width:100% !important; box-sizing:border-box; padding-bottom:12px; }}
    .tilecell {{ padding-bottom:28px !important; margin-bottom:12px; }}
    .gap {{ display:none !important; }}
    .h1 {{ font-size:34px !important; line-height:36px !important; }}
  }}
</style>
</head>
<body style="margin:0;padding:0;background:{PAGE};">

<!-- PREHEADER -->
<span style="display:none;visibility:hidden;opacity:0;height:0;width:0;font-size:1px;line-height:1px;color:{PAGE};max-height:0;overflow:hidden;">
  {preheader}
</span>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{PAGE}" style="background:{PAGE};">
<tr><td align="center" style="padding:0 0 40px;">

  <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;">
"""


def header(c, eyebrow_text, h1_html, sub, alt):
    D, Dd = c.D, c.Dd
    return f"""
    <!-- HEADER (native text, gradient {D} to {Dd}) + full-bleed image -->
    <tr><td class="hpx" bgcolor="{Dd}" style="background:{Dd};background-image:linear-gradient(165deg,{D} 0%,{Dd} 100%);padding:40px 40px 56px;">
      <img src="./assets/savvy-wordmark-white.png" width="92" alt="Savvy" style="width:92px;height:auto;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:48px;border-collapse:separate;"><tr><td style="border:1px solid #C7BCA1;border-radius:999px;padding:7px 14px;font-family:{SANS};font-size:10px;line-height:11px;letter-spacing:0.08em;text-transform:uppercase;color:#C7BCA1;">{eyebrow_text}</td></tr></table>
      <h1 class="h1" style="margin:20px 0 0;font-family:{SANS};font-weight:300;font-size:42px;line-height:44px;letter-spacing:-0.04em;color:#FFFFFF;">{h1_html}</h1>
      <p style="margin:16px 0 0;font-family:{SANS};font-weight:300;font-size:17px;line-height:26px;color:#DDE5E1;">{sub}</p>
    </td></tr>
    <tr><td bgcolor="{Dd}" style="background:{Dd};padding:0;line-height:0;font-size:0;">
      <img src="./assets/header-{c.n}.jpg" width="600" alt="{alt}" style="width:100%;max-width:600px;height:auto;">
    </td></tr>
"""


def intro(paras):
    ps = [f'<p style="margin:0 0 18px;color:{INK};">Hi there,</p>']
    for i, p_ in enumerate(paras):
        ps.append(f'<p style="margin:0{" 0 18px" if i < len(paras)-1 else ""};color:{INK};">{p_}</p>')
    return f"""
    <tr><td class="px" style="padding:56px 40px 0;font-family:{SANS};font-size:17px;line-height:28px;">
      {''.join(ps)}
    </td></tr>
"""


def body_area(blocks, gap=SEC, pt=SEC):
    return f"""
    <tr><td class="px" style="padding:{pt}px 40px 0;">
{stack_rows(blocks, gap)}
    </td></tr>
"""


def footer(lead=None, notes=None):
    notes_html = "".join(f'<div style="margin-top:12px;">{n}</div>' for n in (notes or []))
    return f"""
    <!-- FOOTER -->
    <tr><td class="px" align="center" style="padding:{SEC}px 40px 8px;font-family:{SANS};font-size:12px;line-height:19px;color:{MUTED};">
      <img src="./assets/savvy-wordmark-black.png" width="88" alt="Savvy" style="width:88px;height:auto;margin:0 auto 22px;">
      <div>{lead or ""}</div>
      <div style="margin-top:14px;">Savvy Wealth, 41 East 11th Street, New York, NY 10003, United States</div>
      <div style="margin-top:6px;"><a href="#" style="color:{MUTED};text-decoration:underline;">Unsubscribe</a> &nbsp;·&nbsp; <a href="#" style="color:{MUTED};text-decoration:underline;">Manage preferences</a></div>
      {notes_html}
    </td></tr>

  </table>
</td></tr>
</table>
</body>
</html>
"""


def lnk(text): return f'<a href="#" style="color:{MUTED};text-decoration:underline;">{text}</a>'
CHOOSE = lnk("Not the right time? Choose when to hear from us")
DISCL = ["[Standard Savvy email disclosure]", "[SWIM disclosure]"]


def finish(n, subject, preheader, hdr, middle, lead, notes=None):
    open(os.path.join(HERE, f"nurture-{n}.html"), "w").write(head(n, subject, preheader) + hdr + middle + footer(lead, notes))


def three_cols(items):
    """items: [(icon, title, body)] -> 3 unboxed columns."""
    cells = [col(icon(i) + title(ti, 19) + para(bd, 15, 10)) for i, ti, bd in items]
    return grid(cells, [162, 162, 162], 16)


# ============================================================================================ EMAILS
# ---- 1 ----------------------------------------------------------------------------------------
c = Ctx(1)
hdr = header(c, "Savvy Investment Management", f"Meet {bold('SWIM')}", "Day-to-day investment management, so you can focus on clients.",
             "Advisors and the SWIM team working side by side in the Savvy office.")
mid = intro(["SWIM, Savvy Wealth Investment Management, is Savvy&rsquo;s in-house investment management offering. It brings CIO-designed, tax-aware portfolios and ongoing management to your clients. With a well-rounded range of investment solutions, you can manage all of your clients&rsquo; accounts in one place.",
             "You choose which clients to enroll, and when. Your clients stay your clients while we handle the portfolio work behind the scenes."])
def who_row(label, you):
    chip = (f'<span style="display:inline-block;padding:4px 9px;border-radius:4px;background:{c.D};color:#FFFFFF;font-size:11px;line-height:14px;font-weight:500;white-space:nowrap;">You</span>' if you
            else f'<span style="display:inline-block;padding:3px 8px;border-radius:4px;border:1px solid {c.D};color:{c.D};font-size:11px;line-height:14px;font-weight:500;white-space:nowrap;">SWIM team</span>')
    return (f'<tr><td style="padding:14px 0;border-top:1px solid {HAIR};font-size:14px;line-height:18px;color:{INK};padding-right:8px;">{label}</td>'
            f'<td align="right" style="padding:11px 0;border-top:1px solid {HAIR};">{chip}</td></tr>')


who = (eyb("Who handles what") +
       f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:14px;font-family:{SANS};">' +
       "".join(who_row(l, y) for l, y in [("Client conversations", 1), ("Planning", 1), ("Portfolio management", 0), ("Ongoing management", 0)]) +
       f'</table>')


def pt(icon_name, ti, tx): return icon(icon_name, "g", 36, 16) + title(ti, 19) + para(tx, 15, 10)


grid1 = (tiles_row([pt("clock", "Time back for what matters", "The SWIM team handles day-to-day investment management for the clients you enroll. That gives you hours back for planning conversations, new relationships, and growing your practice."),
                    pt("globe", "Strategies that fit your clients&rsquo; goals", "Your clients get access to investment strategies matched to their financial goals, designed by our CIO and managed on an ongoing basis.")]) + spacer(16) +
         tiles_row([pt("circles", "One place, full picture", "All of your clients&rsquo; accounts stay in one place, so you can see and manage the whole practice together. You stay in the driver&rsquo;s seat of every client relationship."), who]))
cta1 = cta(c, "How to get started", "See how our CIO approaches investing", "See which strategies could fit your clients. Take a look whenever you have a few minutes, and you choose when to enroll.",
           [("Explore investment research", "white"), ("Learn about our strategies", "outline-w")])
mid += body_area([grid1, cta1, cio_tile()])
finish(1, "Day-to-day investment management, so you can focus on clients", "SWIM is Savvy's in-house investment management. You choose which clients to enroll, and when.", hdr, mid, CHOOSE)

# ---- 2 ----------------------------------------------------------------------------------------
c = Ctx(2)
hdr = header(c, "Meet the team", f"The people behind {bold('SWIM')}", "A quick introduction to the team behind your clients&rsquo; portfolios.",
             "Anshul Sharma, Savvy's Chief Investment Officer, and members of the SWIM team in orbit around a shared center.")
mid = intro(["When you consider a new investment solution for your clients, it helps to know who is behind it. Here is a quick introduction to the SWIM team."])
def vtile(icon_name, ti, tx):
    inner = (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
             f'<td width="72" valign="top" style="width:72px;"><img src="./assets/icon-{icon_name}-g.png" width="44" height="44" alt="" style="width:44px;height:44px;"></td>'
             f'<td valign="top">{title(ti, 21)}{para(tx, 15, 8)}</td></tr></table>')
    return tile(inner, ECRU, "32px")


points = stack_rows([vtile("orbit", "Guided by our CIO", "Anshul Sharma, our Chief Investment Officer, leads Savvy&rsquo;s investment strategy and portfolio design. SWIM portfolios are designed in-house by our own team."),
                     vtile("pair", "A team that works alongside you", "The SWIM team manages the portfolios for the clients you choose to enroll, and reviews portfolios you send in. You decide which clients to enroll, and when."),
                     vtile("chain", "Questions welcome", "If you want to talk through a strategy before deciding anything, the SWIM team is glad to help.")], 16)
member = (f'<div style="height:150px;background:{ECRU};border-radius:{R}px;font-size:0;line-height:0;">&nbsp;</div>' +
          title("[Team member name]", 17, 16) + t("[Title]", 13, 18, GOLD, 400, 2) + para("[One-line bio, confirmed by that person and the SWIM team]", 14, 8))
team = eyb("The SWIM team") + '<div style="height:20px;font-size:0;line-height:0;">&nbsp;</div>' + grid([member, member, member], [162, 162, 162], 16)
cta2 = cta(c, "Your next step", "Want to talk it through?", "Book time with the SWIM team to ask questions before you decide anything, or get to know the team first.",
           [("Chat with the SWIM team", "white"), ("Get to know the SWIM team", "outline-w")])
mid += body_area([points, team, cta2, cio_tile(), sign_off()])
finish(2, "Meet the people behind SWIM", "A quick introduction to the team behind your clients' portfolios.", hdr, mid, CHOOSE, DISCL)

# ---- 3 ----------------------------------------------------------------------------------------
c = Ctx(3)
hdr = header(c, "What you get", f"What SWIM gives<br>your {bold('practice')}", "The benefits behind the numbers.", "A Savvy advisor focused at his desk.")
mid = intro(["A quick look at how advisors across Savvy use SWIM today."])


def stat_t(num, label): return t(num, 52, 54, c.D, 300, 0, "letter-spacing:-0.04em;") + para(label, 15, 10)


stats = stack_rows([tiles_row([stat_t("75%", "of Savvy advisors have enrolled clients in SWIM"), stat_t("$4.6B", "in client assets enrolled in SWIM")]),
                    tiles_row([stat_t("9 hrs", "a week back, on average, reported by advisors who outsource investment management"), stat_t("12", "strategies, on average, in each SWIM advisor&rsquo;s practice, all managed by the SWIM team")])], 16)
foot = t("Savvy figures are internal data as of November 2026. 9 hours a week: AssetMark / 8 Acre Perspective, &ldquo;The Impact of Outsourcing,&rdquo; 697 advisors surveyed January to March 2024. Not specific to Savvy advisors.", 12, 19, MUTED, 400, 24)


def quote(img, name, role, text):
    who_ = (f'<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px;"><tr>'
            f'<td width="72" valign="middle" style="width:72px;"><img src="./assets/{img}" width="56" height="56" alt="{name}" style="width:56px;height:56px;border-radius:50%;"></td>'
            f'<td valign="middle">{t(name, 15, 20, INK, 500)}{t(role, 14, 20, "#333333", 400, 2)}</td></tr></table>')
    return tile(t("&ldquo;" + text + "&rdquo;", 19, 29, INK, 300, 0, "letter-spacing:-0.01em;") + who_, ECRU, "32px")


quotes = (eyb("From advisors on Savvy") + t("Hear from advisors who have enrolled clients in SWIM, in their own words.", 28, 34, INK, 300, 12, "letter-spacing:-0.02em;") +
          '<div style="height:28px;font-size:0;line-height:0;">&nbsp;</div>' +
          stack_rows([
              quote("advisor-ed-wildermuth.png", "Ed Wildermuth", "Senior Financial Planner, Mosaic Wealth Advisors", "It&rsquo;s really given me a lot more time back. It&rsquo;s been amazing to take the portfolio manager hat off, give it to the SWIM team, and really give myself back a lot of time to focus in those client meetings."),
              quote("advisor-derek-williams.png", "Derek Williams", "Co-Founder, True Harvest Private Wealth", "The financial models that we have through SWIM allow us to align clients&rsquo; risk tolerance and allocate correctly to a portfolio built out that the Savvy team has created, and they&rsquo;re constantly improving it."),
              quote("advisor-steven-harp.png", "Steven Harp", "Founder and CEO, Colorado Wealth Group", "It&rsquo;s a way for us to almost subcontract that piece of the business so we aren&rsquo;t the ones having to day trade, and we could focus on our client. Our clients are benefiting greatly because the performance speaks for itself.")], 16))
cta3 = cta(c, None, "Ready to see it with your own clients?", "Choose a household you would like the SWIM team to review. You pick the client and the timing.", [("Review a household today", "white"), ("See why advisors enroll", "outline-w")])
mid += body_area([stats + foot, quotes, cta3])
finish(3, "Here is what advisors get back when they enroll clients in SWIM", "75% of Savvy advisors have enrolled clients in SWIM. Here is what they get back.", hdr, mid,
       'Busy right now? That is okay. Let us know when to check back in<br>so SWIM stays on your radar without the extra emails.<br>' + lnk("Choose when we check back"))

# ---- 4 ----------------------------------------------------------------------------------------
c = Ctx(4)
hdr = header(c, "Strategies", f"The strategies behind {bold('SWIM')}", "A closer look at three of the strategies you can offer.", "Advisors reviewing portfolios together at a table.")
mid = intro(["SWIM gives you a range of investment strategies to match to your clients. Here is a closer look at 3 of them, including our newest, Savvy Fixed Income."])
new_tag = f'<span style="display:inline-block;margin-left:10px;padding:4px 8px;background:{c.D};border-radius:3px;font-size:10px;line-height:11px;font-weight:500;letter-spacing:0.08em;text-transform:uppercase;color:#FFFFFF;vertical-align:4px;">New</span>'


def fy(you, clients):
    return eyb("For you") + para(you, 15, 8) + eyb("For your clients", GOLD, 20) + para(clients, 15, 8)


def strat_inner(name, desc, you, clients, tag=""):
    two = grid([eyb("For you") + para(you, 15, 8), eyb("For your clients") + para(clients, 15, 8)], [264, 264], 24)
    return title(name + tag, 22) + para(desc, 16, 10) + f'<div style="height:20px;font-size:0;line-height:0;">&nbsp;</div>' + two


s1 = list_row("concentric", title("Savvy Total Portfolios", 22), para("Actively managed portfolios from our investment team, led by our CIO.", 16, 10) + '<div style="height:20px;font-size:0;line-height:0;">&nbsp;</div>' +
              fy("The SWIM team handles day-to-day management, so you spend less time on portfolio upkeep.", "A professionally managed portfolio, designed by an in-house team and managed on an ongoing basis."))
s2 = list_row("globe", title("Direct Indexing", 22), para("Lets a client hold the individual stocks of an index instead of a fund.", 16, 10) + '<div style="height:20px;font-size:0;line-height:0;">&nbsp;</div>' +
              fy("A way to offer more personalized portfolios without building them yourself.", "A portfolio that can reflect their preferences."), last=True)
s3 = tile(f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td width="72" valign="top" style="width:72px;"><img src="./assets/icon-layers-g.png" width="44" height="44" alt="" style="width:44px;height:44px;"></td><td valign="top">'
          + title("Savvy Fixed Income" + new_tag, 22) + para("Our newest strategy, built for the fixed income part of a client&rsquo;s portfolio.", 16, 10) + '<div style="height:20px;font-size:0;line-height:0;">&nbsp;</div>' +
          fy("The SWIM team manages the bond allocation, so you don&rsquo;t have to build and maintain it yourself.", "A professionally managed fixed income allocation that fits alongside the rest of their portfolio.")
          + '</td></tr></table>', ECRU, "36px 32px")
cta4 = cta(c, None, "Ready to see one in action?", "You can submit a portfolio review task any time.", [("See all SWIM strategies", "white")])
mid += body_area([s1 + s2, s3, cta4, sign_off()], gap=48)
finish(4, "The strategies behind SWIM", "A closer look at 3 SWIM strategies, including our newest, Savvy Fixed Income.", hdr, mid, CHOOSE, DISCL)

# ---- 5 ----------------------------------------------------------------------------------------
c = Ctx(5)
hdr = header(c, "Straight answers", f"Questions advisors<br>ask about {bold('SWIM')}", "Time, taxes, and how SWIM fits your approach.", "Two advisors in conversation at an outdoor table.")
mid = intro(["Advisors tell us the same few things come up when they think about SWIM. Here are straight answers."])
qa = (list_row("clock", title("Will I get more time with my clients?", 21), para("Yes. The SWIM team takes over the back-office work of investment management, like research, rebalancing, and trading, so you have more time for client conversations. You still choose which clients to enroll and when, and your clients stay your clients.", 16, 10)) +
      list_row("transfer", title("What about taxes when I move a client?", 21), para("SWIM portfolios are tax-aware. Moving a client into a new portfolio can have tax implications, so before you decide, the SWIM team can prepare a transition analysis that shows what a move would involve.", 16, 10) + btn("Request a transition analysis", "black")) +
      list_row("circles", title("Can I still use my own approach for some clients?", 21), para("Yes. You decide client by client. SWIM sits alongside how you manage other clients today, and advisor custom models are available when a client needs a more tailored approach.", 16, 10), last=True))


def step(label, ti, tx, first=False):
    bt = "" if first else "border-top:1px solid #CDC3AB;"
    return f'<div style="{bt}padding:22px 0 {0 if first else 0}px;margin-top:{0 if first else 22}px;">' + t(label, 11, 12, GOLD, 400, 0, "letter-spacing:0.08em;text-transform:uppercase;") + title(ti, 20, 12) + para(tx, 15, 8) + '</div>'


process = tile(eyb("The process") + t("What happens after you enroll", 30, 34, INK, 300, 12, "letter-spacing:-0.02em;") + '<div style="height:24px;font-size:0;line-height:0;">&nbsp;</div>' +
               step("Step 1", "You submit a request", "Choose the clients you want to enroll and submit your enrollment request.", True) +
               step("Step 2", "We handle the setup", "The SWIM team handles the implementation for each client you enroll.") +
               step("Step 3", "We manage day to day", "Research, rebalancing, and trading continue with the SWIM team."), ECRU, "36px 32px")
cta5 = cta(c, "Your next step", "We&rsquo;re here when you&rsquo;re ready", "Have a question about taxes, timing, or how SWIM fits with your approach? The SWIM team can walk you through it.", [("Talk to the SWIM team", "white")])
mid += body_area([qa, process, cta5])
finish(5, "Questions advisors ask before enrolling clients in SWIM", "Time, taxes, and how SWIM fits your approach. Straight answers from the SWIM team.", hdr, mid,
       "Busy right now? That&rsquo;s okay. Choose when we check back,<br>and we&rsquo;ll pause these emails until then.<br>" + lnk("Choose when we check back"))

# ---- 6 ----------------------------------------------------------------------------------------
c = Ctx(6)
hdr = header(c, "Quick check-in", f"What would help<br>you {bold('get started?')}", "Pick a next step, or tell us when to check back.", "Two advisors walking and talking on a city street.")
mid = intro(["You&rsquo;ve been part of Savvy for a few months now, and we wanted to check in on your investment management experience.",
             "Every advisor&rsquo;s path to SWIM is unique. Some start with a few clients, some enroll in bulk during their transition, and others take their time. We&rsquo;d like to know where we can help you most."])


def option(ti, d):
    inner = (f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
             f'<td valign="top"><a href="#" style="text-decoration:none;">{title(ti, 21)}</a>{para(d, 15, 8)}</td>'
             f'<td width="48" align="right" valign="top" style="width:48px;"><a href="#"><img src="./assets/icon-arrow-g.png" width="28" height="28" alt="" style="width:28px;height:28px;margin-left:auto;"></a></td></tr></table>')
    return tile(inner, ECRU, "28px 32px")


opts = (eyb("What would help most?") + '<div style="height:20px;font-size:0;line-height:0;">&nbsp;</div>' +
        stack_rows([option("Help me find investment opportunities for my clients", "The SWIM team reviews your book and suggests which households to start with."),
                    option("Send me materials to talk to my clients", "Get the client conversation toolkit, with explainers and answers to common client questions."),
                    option("Connect me with an advisor using SWIM", "Hear from an advisor who has already enrolled clients and ask what it was like."),
                    option("Set up a call with the SWIM team", "Talk through your questions, your timing, or anything else on your mind.")], 16))
cta6 = cta(c, "Your next step", "Ready for a closer look?", "Submit a portfolio review task in your dashboard, and the SWIM team will send you a report.", [("Submit a portfolio review task", "white")])
mid += body_area([opts, cta6])
finish(6, "A quick check-in on SWIM", "You've been part of Savvy for a few months. Tell us where we can help most.", hdr, mid, None)
print("built V2 emails 1-6")
