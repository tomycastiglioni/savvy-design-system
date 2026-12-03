# Meeting workflow animation

Landing-page product animations for the Savvy Intelligence meeting workflow,
built with [Remotion](https://www.remotion.dev). Output: 1300×900, 60 fps.
Plus the Savvy Intelligence 2.0 launch video (`Launch`, 1920×1080, 60 fps)
and iPhone screen recordings of mobile prep (`MobilePrep`), the household
summary (`MobileHousehold`) and the meeting recap (`MobileRecap`), all
1080×2348, 60 fps.

## Compositions

| ID | Workflow | Length | Poster frame |
| --- | --- | --- | --- |
| `MeetingPrep` | 01 · Meeting prep — "Prepared before you ask" | 12 s | 153 (2.55 s) |
| `Delivery` | 02 · Delivery — live charts and what-ifs | 12 s | 240 (4.0 s) |
| `Capture` | 03 · Meeting capture — "Every conversation, on the record" | 12 s | 90 (1.5 s) |
| `Recap` | 04 · Recap & follow-through — "The meeting ends. The follow-up doesn't wait." | 16 s | 505 (8.4 s) |
| `Launch` | Savvy Intelligence 2.0 launch video, 1920×1080 | 44 s | 1080 (18.0 s) |
| `MobilePrep` | iPhone screen recording, 1080×2348 — morning prep for the Dave R. review | 3.5 s | 150 (2.5 s) |
| `MobileHousehold` | iPhone screen recording, 1080×2348 — the Dave R. household summary and agenda | 3 s | 150 (2.5 s) |
| `MobileRecap` | iPhone screen recording, 1080×2348 — the Dave R. review recap, follow-up sent | 3 s | 110 (1.83 s) |

Each workflow sits on its section's gradient (`BG` in `src/shared/theme.ts`,
the same gradients as the launch video): Meeting prep is cream, Delivery is
mint, Capture is gold and Recap is blue.

`MeetingPrep` beats: home "For your review" card → click "Review prep document"
→ loading household → Household context → Meeting agenda (from the Quarterly
Review template) → Outstanding tasks.

`Delivery` beats: Graphs with one chart (Account breakdown) and one "Add graph"
slot → the click builds Retirement projection → "Present" on it goes full screen → what-if controls slide in; dragging
contributions, expected return and inflation redraws the projection live.

`Capture` beats: vector iPhone recording the meeting (32:03 → 32:05) → tap
Stop → Transcribing → tap "Stop and get recap" → Writing your recap → notes
(Summary, Transcription, Summary) → the phone grows into the desktop recap
(same panel as the 01 prep document: title and meeting line, then the summary)
and scrolls.

`Recap` beats: opens on `Capture`'s last frame (identical apart from the
background) → keeps scrolling into the topic summary and four suggested tasks →
"Create client document" → editor + live preview with the firm's logo (add the
Retirement projection graph, the preview scrolls back to the top, save; the
document stays in Sans) → "Draft client email" → "Analyzing your writing
style…" with the advisor's style tags → the email opens with its greeting and
first line written and writes the rest from "As agreed…" → Send → "Email sent".

`MobilePrep` beats (a plain screen recording: no phone frame, no touches, no
notification; the phone plays itself): Peter's "Good morning" screen with the
next meeting's card loading (shimmer placeholders, "Preparing…") → "Prep
ready" → four short rows fill in top to bottom (Summary, Task, Flagged,
Agenda) → "Open prep". Text is a few words per row so it reads in 3.5 s. All
layout is in iOS points (360×782.67) and scaled ×3; beats are in
`src/mobile-prep/timeline.ts`, copy in `src/mobile-prep/content.ts`. Sounds
(`src/mobile-prep/Sfx.tsx`, ElevenLabs takes in `public/audio/mobile-prep/`): a
soft rise while it loads, a chime on "Prep ready", and a pluck per row that
climbs a pentatonic step each time.

`MobileHousehold` beats (the screen behind "Open prep", same style and sounds):
the header rises in → the assets card → $2.4M counts up while the growth line
draws → "+6.1%" pops as the number lands → the three agenda items fill in →
hold. Beats in `src/mobile-household/timeline.ts`, copy in
`src/mobile-household/content.ts` ($2.4M and the four accounts are placeholder
figures). `MobileHouseholdOptions` keeps the three static directions that were
reviewed (A, the one built, plus B · cards and C · brief).

`MobileRecap` beats (after the meeting, same style and sounds): "Recorded ·
42 min" and "Review recap" rise in → the summary card's three points check in →
the drafted follow-up email and "Send follow-up" → Send is pressed → "Sent to
Dave". Option A of `MobileRecapOptions` with option C's header; beats in
`src/mobile-recap/timeline.ts`, copy in `src/mobile-recap/content.ts` (the
Dec 10 date and the 42 min length are placeholders).

`Launch30` is the launch video (32.6 s, 1920×1080, 60 fps, with sound): one
client meeting followed through Prep → Meet → Deliver, closing on "Prep,
meet, deliver, and so much more. That's your whole practice, working for
you." It opens on "Deliver
more for your clients with Savvy Intelligence", scrolls into the advisor's
client list (by last name; the names are made up) and scrolls down to Allison
& Frank Chan, whose row becomes the prep card once the opening line has
ended. Beats are in
`src/launch30/timeline.ts`: the approved 30 s cut's beats, with time added or
taken only where the picture holds, so the voiceover plays at its natural
pace with a pause after each line, and a close built on the voiceover (each
word lands as it's said); scenes in `src/launch30/scenes/` reuse the
storyboard frames' pieces, so the video and the stills stay in sync. The
tracker's active step has a ring that fills with the time left in its phase
(no connector lines). The cursor picks the client, clicks Review prep, then
"Retirement plan" in the agenda, which lifts out and is presented; its
projection draws in from left to right as it lands. The client then asks
"What if we save $15K more a year?" in a chat bubble that writes itself out,
and the contributions slider answers it live. While the phone records, the
client's CRM profile sits beside it with its meeting notes filling in
("Syncing" → "Synced"). After Send, the email folds into an "Email sent"
banner and a "Sent to your team" card hands each approved task to one person
(placeholder names; photos in `public/launch30/team/`). Sound cues are in
`src/launch30/Sfx.tsx`, kept soft and warm: a short swish on text reveals, a
rounded whoosh on the big moves, plucks as the question arrives, as the notes
sync and as each task reaches the team, a two-note
chime when the phone starts recording, a rising shimmer as it starts writing
the recap (`public/audio/launch30/`, ElevenLabs text to sound, trimmed,
filtered and peak-normalized; levels are set in `Sfx.tsx`), and the launch
kit's click and sent chime. The logo end card has no sound effect.
Jeremy B.'s voiceover (ElevenLabs v4, one file per line in
`public/audio/launch30/vo/`, placed by the timeline; cut from the takes with
60 ms of room either side and processed together with
`highpass=f=70,loudnorm=I=-16:TP=-1.5:LRA=7`) and the licensed track
"Slaptastic" (Steven Beddall, `src/launch30/Music.tsx`) play under them: the
music dips under each VO line, its break falls on the meeting capture and its
final hit on the logo. Export
with 4 dB of gain and a limiter (`-af "volume=4dB,alimiter=limit=0.89:level=false"`).

`Launch30-15s` and `Launch30-6s` (folder "Launch30-cutdowns",
`src/launch30/Cutdowns.tsx`) are cutdowns: stretches of the 30 s scenes, with
their sound effects, crossfaded one into the next, then the close ("Prep.
Meet. Deliver." / "And so much more.") and the logo, no tagline. 15 s: the
prep card and document, the plan presented with its what-if, the recap, with
the prep, meet and first deliver lines. 6 s (`Launch30Six`): three beats of
about 1.5 s, each its word on top and one simple card under it, centred
together, as the word is said ("Prep." and the prep-ready card, "Meet." and
the retirement plan with its line rising, "Deliver." and "Email sent");
"and so much more" is only said; then the logo. `scripts/launch30-cutdowns-audio.sh`
makes the voiceover edits and the music edits (final hit on the logo:
13.27 s and 4.7 s; from the 30 s cut, so not in the repo). Export as for
`Launch30` (the 6 s with `volume=5.3dB` to match its loudness). They run 14.9 s and 5.9 s, just under YouTube's 15 s in-stream and 6 s bumper limits; keep exports from running over (`-t`).

`Launch30-4x5`, `Launch30-1x1` and `Launch30-9x16` are the same video resized
(1080 wide, same timing and sound; `src/launch30/Formats.tsx`). The 16:9
picture is drawn in layers, each placed on the frame on its own: the product
UI centred as in the sneak peek, in the lower part of the frame, with a soft
bottom edge (the phone and the email still rise in from out of view); each
phase's headline top left on a 75 px margin; the opening page and the close
centred; the tracker on top.

`MoreWays-*` are the seven card graphics of the website's "More ways Savvy
Intelligence moves your practice forward" section (Figma: Innovation
Campaign, "-> Motion"), each a seamless loop at its Figma size with a
transparent background, to sit on the site's card glass (`-preview` puts it on
the glass): `say` (Just say what you need, 12 s), `know` (Know more than they
expect, 13 s), `report` (Every report sounds like you wrote it, 13 s), `day`
(Start the day, 10 s), `monitor` (Monitor across your book, 11 s), `hunt`
(Skip the data hunting, 11 s) and `more` (And a whole lot more, a 24 s
scroll). Each card is a component driven by a few states
(`src/more-ways/cards/`), so the storyboards (`MoreWays-board-*`) and the loops
share it. `scripts/more-ways-export.sh` renders them at 2× into
`out/more-ways/export/`: ProRes 4444 masters with alpha (`mov/`), VP9 WebM with
alpha (`webm/`, Chrome, Firefox, Edge), animated WebP with alpha at 30 fps
(`webp/`, `scripts/more-ways-webp.py`; plays as a plain `<img>` in every
current browser, Safari included) and previews (`preview/`). For video in
Safari, HEVC with alpha is needed, which only Apple's encoder makes; on a Mac:
`avconvert --preset PresetHEVCHighestQualityWithAlpha --source in.mov --output out.mov`.
On the site, list the HEVC file first, then the WebM:
`<video autoplay loop muted playsinline><source src="x.mov" type='video/mp4; codecs="hvc1"'><source src="x.webm" type="video/webm"></video>`.
Medium-weight Diatype falls back to Regular until `ABCDiatype-Medium.otf` is in
`public/fonts/`.

The section's second version (Figma "Hero", 25683:472) adds five more, all on
the dark card: `record` (Every agent works from the same client record, 534×264,
12 s: the sources flow into one client record, three agents light up from it, a
new one arrives connected on day 1), `dayone` (Ready on day 1, at no added cost,
700×350, 11 s: Savvy Intelligence built in and on, four tools covered in turn,
the added cost counting down to $0; the prices are illustrative), `service`
(Backed by your service team at Savvy, 700×376, 13 s: requests from a meeting
approved and routed to the team, then in progress and done), `briefing` (Start
the day, the briefing as it waits on the dashboard across the whole book,
534×290, 10 s), `knowbook` (Know more than they expect, 617×350: the whole
book read from one record, stopping on a Roth window, an upcoming RMD and
portfolio drift; frames for approval) and `morewide` (the 617×376 "whole lot
more", larger chips, the scroll slowed to 40 s a run). `scripts/more-ways-export.sh v2` exports them to
`out/more-ways/v2/export/`; `web/more-ways/and-a-whole-lot-more-wide.html` is
the wide card as CSS, starting where Figma places the rows.

`Launch30Peek` is the website sneak peek: the same scenes with no text (no
opening line, headlines or client question), no tracker and no sound, the
product UI slid to the centre of the frame as each card comes in
(`src/launch30/Peek.tsx`). `scripts/launch30-peek.sh` turns a render of
0:01.4–0:18.7 into two 10.4 s loops (MP4 and GIF), each opening on the client list: `2colors` (beige → green, normal
speed, to the phone landing) and `3colors` (beige → green → blue, 1.425×, to
the recap). Both skip stretches where nothing moves and crossfade into their
own first frame, so they loop without a seam.

`AdPrep4x5`, `AdMeet4x5`, `AdCapture4x5` and `AdDeliver4x5` (1080×1350,
60 fps, no sound), with `…1x1` (1080×1080), `…9x16` (1080×1920) and
`…1200x628` (landscape link ads) versions, are the Innovation Campaign ads "01 — Meeting steps (4x5) v3" from Figma,
animated: the v3 layout (Savvy logo, ABC Diatype Light
headline, body copy, the step's gradient) with that step's workflow laid out
for the 4:5 frame (`src/ads/`, copy and sizes as in Figma): bigger than on the
website, left edge on the text margin, free to run off the right and bottom.
Prep has its own home screen (stats as a 2×2 grid, the review card under them)
and a larger prep document; Meet is one card (the "Add graph" slot, then the
Retirement projection, a blinking "Presenting" pill once it is presented)
with two what-if controls under the chart (contributions, and the retirement
age down to 63, the ad's question; in the ad it moves the projection); Capture
adds the launch video's CRM profile card beside the phone (notes syncing, then
"Synced"); Capture and Deliver are the workflow videos seen through a camera (`src/ads/Camera.tsx`)
that keeps each step on the margin and every clicked button in frame (the
loading and writing-style cards centred between the copy and the bottom).
Graphics start 80 px under the copy. Prep,
Meet and Capture start 0.6 s in so the first frame already shows the UI;
Deliver starts 3.25 s in, on the suggested tasks.
1:1 and 9:16 reuse the Figma text block (75% in 1:1; in 9:16 it starts 250 px
down, and clicked buttons and centred cards stay above 1600 px, clear of the
story/reel overlays) and fit each graphic to the room left (per-format sizes
in `src/ads/layout.ts` and the scenes). 1200×628 is landscape: the text block
at 58% on the left, centred top to bottom, and the graphic on the right. The
scenes lay out on their usual 1080-wide canvas with the graphic line near its
top, shown at 0.6× against the frame's right edge (`LANDSCAPE` in
`src/ads/layout.ts`); Prep's home and Meet's card are centred top to bottom,
the documents open on the graphic line and run off the bottom. Render all 16
with `scripts/meeting-steps-ads.sh` (or `scripts/meeting-steps-ads.sh 1200x628`)
to `out/ads/meeting-steps/<format>/`.

`MobileCommercialOptions` and `MobileCommercial-board-*` (folder
"Mobile-commercial", `src/mobile-commercial/`) are the static options for the
commercial's three phone screens, three each, laid out like the earlier mobile
videos (1080×2348, iOS points ×3): the meeting (Annual review · Dave R. ·
10:30 AM · Pebble Creek GC, household summary and agenda), Dave's retirement
plan (on track, one result) and the follow-up (recap ready → sent). Each frame
of `MobileCommercialOptions` is one option (`--frame=0` … `11`); the boards
show each screen's options side by side. `MobileCommercial-meeting`,
`-plan` and `-recap` are the chosen ones animated (`Animated.tsx`, 60 fps,
with the MobilePrep UI sounds): 1A builds in; 2A builds in, then "What if I
retire 5 years later?" appears, the retirement-age slider moves to 70 on its
own and the projection climbs higher over the current plan, dashed ($4.2M →
$5.1M at 95, 94% → 99%), untouched. Its card is the web's "Retirement plan"
presentation at phone size (`WhatIfChart` and `WhatIfSlider` in `Screens.tsx`,
after `src/launch30/components/Chart.tsx`): the climbing curve with its soft
area and end tag, and the Contributions / Retirement age sliders under it; on 3 the recap
builds in, the subject taps "Send follow-up" (no finger, as in a recording) and
the button changes in place, colour, icon and text, to "Follow-up sent."; the
button's centre sits ~76% down the screen, where the subject's thumb lands in the
live shot (`RL` in `RecapScreen`), with "Sent to Dave R." under it; then
a check fills the screen. Each holds at the end for the edit. `scripts/mobile-commercial-export.sh`
renders ProRes masters, MP4s with sound and silent MP4s.
`MobileCommercial-notification` (`LockScreen.tsx`, 2 s) is the lock screen just
before the follow-up: a "Savvy" / "Notification" banner rises in at 0.2 s
with a chime; the app icon is the S mark on white
(`public/mobile-commercial/savvy-app-icon-mark.png`). The status bar takes an optional
`time` and a `light` variant (`src/mobile-prep/components/SystemUI.tsx`).

`Hero-board-*` (folder "Hero-storyboards", `src/hero/`) are the storyboards for
the website hero's pill graphics, one per pill, 620×360 (the hero's graphic
area, ~1.72:1), in the bento cards' style and transparent: `scenarios`
(Financial planning scenarios), `prep` (Automated meeting prep), `summaries`
(Customizable meeting summaries), `contacts` (Household contact summaries),
`report` (Performance report builder) and `prospect` (Prospect analysis).
Each graphic is a component driven by a few states. `Hero-<pill>` are their
seamless loops (11–12 s; `-preview` on the hero's background; the scenarios
card uses what-if sliders, dragged), each ending in a crossfade back to its
first frame; `Hero-still-<pill>` is each in its finished state with no cursor.
`scripts/hero-export.sh` renders them at 2× into `out/hero/export/` (ProRes
4444, VP9 WebM with alpha, animated WebP with alpha, previews and PNGs), as for
the "More ways" cards.

`Email-header` (folder "Email", 600 px wide; render with `--scale=2`) is the
email header: "Prep. Meet. Deliver with Savvy Intelligence." over the three
phase backgrounds in one sweep, with the 30 s video's Prep, Meet and Deliver
screens stepping down in order (`src/email/EmailAssets.tsx`). The screens
also render alone on transparent backgrounds for Figma: `Email-ui-prep`,
`Email-ui-meet`, `Email-ui-deliver` (flat, card-sized), the same with
`-shadow` (the video's card shadow, padded), and `Email-ui-question` (the
client's what-if bubble).

`AdBento-07-say-4x5` … `AdBento-13-summary-1200x628` (folder "Ads-bento") are the
Innovation Campaign's feature-bento ads ("03 — Feature bento (4x5) v3" in
Figma): the Figma copy (logo, Diatype Light headline, body; three typos
fixed: you’re, prospect’s, clients’, with the two headlines widened so they
keep their line count) on the Figma
background (`public/ads/bento/background-4x5.png`, the blurred overlay
flattened), with the matching "More ways" card animation (`src/more-ways/cards/`)
80 px under the copy, its left edge on the 75 px margin, as wide as the margins
allow (`src/ads/bento/BentoAd.tsx`). A card that fits ends with its own edge;
one that doesn't (Know more, Every report and the PDF hunt in 4:5) gets a frame
down to the ad's bottom edge and runs off it. Each ad is one seamless loop of
its card (10–13 s). Ad 13 (Every household, summarized before the call) has a card of its own, `src/more-ways/cards/HouseholdSummary.tsx`: the Chans' household summary filling in section by section, then marked as updated after the last meeting. The copy is measured once the fonts load, so the graphic
follows the line breaks. 1:1 sets the copy at 75% across the full width with
balanced headlines; 9:16 keeps the 4:5 copy, starts at 250 px and centres copy
and card between there and 1650 px; 1200×628 (landscape) sets the copy at 56%
on the left, centred top to bottom, and the card in the right panel (612–1144
px), as wide as the panel allows, centred top to bottom when whole (the PDF
hunt runs off the bottom). Render all 28 with `scripts/bento-ads.sh`
(or `scripts/bento-ads.sh 4x5`) to `out/ads/bento/<format>/`.

`Launch30Storyboard` (19 static frames, 1920×1080, in order F01 … F15 with F07
in two steps and F13 in three) is the storyboard for the 30 s re-cut: the
client list, then one client meeting followed through Prep → Meet → Deliver,
with a phase tracker on top, beige / green / blue backgrounds per phase and
abstract UI (body copy as grey lines). Frames live in `src/launch30/frames/`;
render them with
`npx remotion still Launch30Storyboard out/storyboard/f01.png --frame=0` (etc.).

Notes for the 30 s video (team feedback):

- Text effect: lines rise in from below out of a blur, one after another,
  landing in their final positions. F01 does "Run better meetings with" then
  "Savvy Intelligence"; F13 does "Prep.", "Meet.", "Deliver."; F14 does "Your
  whole practice," then "working for you".
- F01 → F03: the page scrolls up into the client list (layout from the team's
  mock-up), the list scrolls to Allison & Frank Chan and their row morphs
  into the Prep ready card.
- Tracker: a ring around the active step's number fills over that phase
  (Prep 0:03.5–0:09.5, Meet 0:09.5–0:17.5, Deliver 0:17.5–0:24), then pops to
  done. The time saved in the intro went to the recap.
- Cursors only at F03 (picking the client), F03–F05 (Review prep, then
  Retirement plan in the agenda), F07 (what-if drag) and F11 (Send).

`Launch` chapters (from the 25-frame storyboard; chapters start on a 120 BPM
grid of 2 s bars, so a 120 BPM track lines up with every section):

| Time | Chapter | Frames | Built from |
| --- | --- | --- | --- |
| 0–8 s | Intro: title → prompt box → dictated prompt → "Already done" | F1–F5 | new (`scenes/Intro.tsx`) |
| 8–12 s | Meeting prep: loading card → prep document | F6–F7 | 01 (`HouseholdContext`, `DocTabs`) |
| 12–20 s | Live planning: add graph → present → what-ifs | F8–F11 | 02 (charts, graph cards, what-if model) |
| 20–28 s | Meeting capture: phone → desktop recap | F12–F16 | 03, time-remapped (skips the Transcription tab) |
| 28–33.5 s | Client materials: recap → editor + preview | F17–F19 | 04 (`EditorPanel` with a "Draft email to client" button, `PreviewDoc`) |
| 33.5–40 s | Follow-up: writing style → email → sent | F20–F23 | 04 (`WritingStyleLoader`, `EmailDraft`, `EmailSent`) |
| 40–44 s | Tagline → Savvy wordmark | F24–F25 | new (`scenes/Close.tsx`) |

How it fits together: each chapter places a workflow's 1300×900 design space
on the chapter's gradient with a camera (`components/Stage.tsx`, keyframes in
`timeline.ts` → `CAM`). Where the storyboard skips steps, `components/Remap.tsx`
plays the original scenes on their own clock. The launch keeps the workflows'
earlier versions where they have since changed (linked-documents line, serif
switch, no firm logo, smaller "Email sent") through props on the shared scenes. All beats are in
`src/launch/timeline.ts`; the sound cues in `src/launch/Sfx.tsx` follow them.

**Fonts:** headlines use ABC Diatype (Dinamo), which Savvy licenses. It is not
committed because this repo is public: put `ABCDiatype-Regular.otf` and
`ABCDiatype-Bold.otf` in `public/fonts/` before rendering `Launch`.

The ads also need `ABCDiatype-Light.otf` in `public/fonts/` (same license).

**Music:** `Launch30` uses "Slaptastic" (Steven Beddall, Creative Cut · Beat),
which Savvy licenses, so it is not committed either. Build the cut with
`scripts/launch30-music.sh <original.mp3>`; it writes
`public/audio/launch30/music-slaptastic.mp3` (rebuild it if the timeline
moves the logo).

**Sound:** effects in `public/audio/launch/`, trimmed and peak-normalized.
`click` and `whoosh` come from ElevenLabs (text to sound); `send`, `chime`,
`mic`, `tick`, `shimmer`, `success` and `sting` are synthesized stand-ins until
their ElevenLabs takes are generated (replace the file, keep the name). There
is no music track yet.

## Where things live

- `src/shared/` — used by every video so they stay identical: Savvy Kit tokens
  and chart series colors (`theme.ts`), fonts, the cursor (`CursorLayer`), AI
  icon, avatar, reveal.
- `src/<workflow>/timeline.ts` — that video's timeline (seconds). Change a beat here.
- `src/meeting-prep/`, `src/delivery/`, `src/capture/`, `src/recap/` — per-video geometry, scenes and charts.
- `src/recap/content.ts` — topics, suggested tasks, writing-style tags and the email text.
- `src/capture/content.ts` — recap text shown on both the phone and the desktop.
- `src/capture/components/Phone.tsx` — the vector iPhone (frame, island, status bar).
- `src/delivery/whatif.ts` — slider definitions, drags and the projection model.
- `public/images/` — AI Savvy icon (`ai-icon.svg`, cropped to the mark), cursors (arrow + tap) and Heather's avatar.
- `src/recap/components/FirmLogo.tsx` — placeholder logo for the advisor's wealth firm (fictional) on the client document.
- `public/fonts/` — DM Sans (incl. italic) + DM Serif Display (SIL OFL), loaded locally;
  Inter (SIL OFL) stands in for SF Pro in `MobilePrep`'s iOS status bar.
- `src/mobile-prep/` — the iPhone video: `screens/MorningScreen.tsx`, plus the
  iOS status bar and home indicator (`components/SystemUI.tsx`).
- `src/launch/` — the launch video: `timeline.ts` (beats, cameras, gradients), `scenes/` (one per chapter), `LaunchCursor.tsx`, `Sfx.tsx`.
- `public/images/savvy-logo.svg` — Savvy wordmark; `public/audio/launch/` — launch sound effects.

Chart colors: Savvy green `#175242`, then golden yellow `#D79F32` and mauve
`#C06F74` from Savvy Kit `color/chart`. Validated colorblind-safe across all
pairs; keep charts to three series (green and deep blue are too close to share one).

## Commands

```console
npm i
npm run dev        # Remotion Studio preview
npm run lint       # eslint + tsc
```

## Export for the web

Render a ProRes master, then encode (shown for `Delivery`; swap the ID, names
and poster frame for `MeetingPrep`):

```console
npx remotion render Delivery out/delivery-master.mov --codec=prores --prores-profile=hq

# Autoplay version
ffmpeg -i out/delivery-master.mov -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart -an out/export/delivery.mp4

# Scroll-scrub version: a keyframe every 6 frames (0.1 s) so seeking stays smooth
ffmpeg -i out/delivery-master.mov -c:v libx264 -preset slow -crf 20 -g 6 -keyint_min 6 -sc_threshold 0 -bf 0 -pix_fmt yuv420p -movflags +faststart -an out/export/delivery-scroll.mp4

# Optional VP9/WebM
ffmpeg -i out/delivery-master.mov -c:v libvpx-vp9 -crf 30 -b:v 0 -row-mt 1 -pix_fmt yuv420p -an out/export/delivery.webm

# Poster frame
npx remotion still Delivery out/export/delivery-poster.png --frame=240
```

Static thumbnails (no cursor or taps, 2× for sharp display), one per workflow:

```console
npx remotion still MeetingPrep out/export/meeting-prep-thumbnail.png --frame=146 --scale=2 --props='{"hideCursor":true}'
npx remotion still Delivery out/export/delivery-thumbnail.png --frame=240 --scale=2 --props='{"hideCursor":true}'
npx remotion still Capture out/export/capture-thumbnail.png --frame=90 --scale=2 --props='{"hideCursor":true}'
npx remotion still Recap out/export/recap-thumbnail.png --frame=505 --scale=2 --props='{"hideCursor":true}'
```

For `MobilePrep` (with sound, poster on the finished card):

```console
npx remotion render MobilePrep out/mobile-prep-master.mov --codec=prores --prores-profile=hq
ffmpeg -i out/mobile-prep-master.mov -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart out/export/mobile-prep.mp4
npx remotion still MobilePrep out/export/mobile-prep-poster.png --frame=150
```

For `MobileHousehold` (with sound, poster on the finished screen):

```console
npx remotion render MobileHousehold out/mobile-household-master.mov --codec=prores --prores-profile=hq
ffmpeg -i out/mobile-household-master.mov -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart out/export/mobile-household.mp4
npx remotion still MobileHousehold out/export/mobile-household-poster.png --frame=150
```

For `MobileRecap` (with sound, poster before Send is pressed):

```console
npx remotion render MobileRecap out/mobile-recap-master.mov --codec=prores --prores-profile=hq
ffmpeg -i out/mobile-recap-master.mov -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart out/export/mobile-recap.mp4
npx remotion still MobileRecap out/export/mobile-recap-poster.png --frame=110
```

For `Launch30` (with sound):

```console
npx remotion render Launch30 out/launch30-master.mov --codec=prores --prores-profile=hq
ffmpeg -i out/launch30-master.mov -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -af "volume=4dB,alimiter=limit=0.89:level=false" -c:a aac -b:a 192k -movflags +faststart out/export/launch30.mp4
```

For `Launch`, render the master with audio and encode with AAC instead of `-an`:

```console
npx remotion render Launch out/launch-master.mov --codec=prores --prores-profile=hq
ffmpeg -i out/launch-master.mov -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart out/export/launch.mp4
npx remotion still Launch out/export/launch-poster.png --frame=1080
```

Remotion is free for teams of up to 3; see https://www.remotion.pro/license.
