# Brand palettes used by past tools

Paste the relevant block into the tool's `SWATCHES` array (the color picker shows each group as a labelled row). Put the brand the tool is for first, then a neutral group. Colors below were copied from the shipped tools; if the user gives a newer brand guide, the guide wins.

## Savvy (Savvy Wealth) — from Savvy Ring Lab, "brand guide palette pages"

```js
{name:'Primary',c:[['White','#FFFFFF'],['Black','#000000'],['Vanilla','#FFF8F1'],['Ecru','#C7BCA1'],['Savvy Gold','#8E7E57']]},
{name:'Secondary',c:[['Maroon','#6B484D'],['Deep Green','#175242'],['Deep Blue','#095972'],['Golden Yellow','#D79F32'],['Lavender','#A98EB1'],['Red','#B63D35'],['Orange','#F19E70'],['Bright Mauve','#C06F74']]},
{name:'Web',c:[['Near Black','#171615'],['Deep Green Dark','#08261E'],['Light Teal','#EEF7F4'],['Teal','#6AE9B8'],['Ecru 10','#FCFBF9'],['Ecru 20','#F5F2EC'],['Ecru 30','#EEEAE1'],['Ecru 80','#D2C9B4']]},
{name:'Product grays',c:[['Cool Gray 01','#767676'],['Cool Gray 02','#A3A3A3'],['Cool Gray 03','#D0D0D0'],['Cool Gray 04','#ECECEC'],['Warm Gray 01','#89837C'],['Warm Gray 02','#B2AAA1'],['Warm Gray 03','#D3CDC4'],['Warm Gray 04','#F5F2EC']]}
```

Brand rule baked into Ring Lab's "brand-safe" randomizer: **at most two Secondary colors in one composition** (background and locked colors count). Backgrounds come from: Black, Near Black, Deep Green Dark, Deep Green, Deep Blue, Maroon, Vanilla, Ecru 20. Keep randomizers inside the palette — Ring Lab's "Gold" preset leaked an off-palette `#4d453b`; don't repeat that.

Packaging formats seen: Lid 13 × 10 in, Spice label 5.3 × 1.75 in, Square 10 × 10 in (export SVG with real-inch `width`/`height`).

## Verus — from Halftone Symbols

```js
{name:'Verus',c:[['Navy','#142635'],['Burgundy','#B12837'],['Gold','#D1993D'],['Paper','#F4F1EA'],['Mauve','#51434B'],['Orange','#D06D4A'],['Peach','#E3BF7F'],['Slate','#48515B']]}
```
Default: Navy ink on Paper.

## Virgin — from Offset Lab / Warp Lab / Cut Lab

```js
{name:'Virgin',c:[['Virgin red','#E10A0A'],['Warm grey','#B8B3AA'],['Cream','#F4F2ED']]},
{name:'Concept palette',c:[['Red','#F60001'],['Black','#141414'],['White','#FFFFFF'],['Purple','#613A80'],['Light blue','#8EB6CB']]}
```
The Virgin tools drifted by one hex digit between files (`#F60000` vs `#F60001`, `#8EB5CA` vs `#8EB6CB`, `#603A81` vs `#613A80`, `#F4F1EA` vs `#F4F2ED`). Pick one value per color and reuse it.

Fonts: Cut Lab embedded the proprietary "VirginScript Medium" (© Virgin Group) as base64. Don't embed a client's licensed font in an artifact without the user confirming they're allowed to; offer a "Load font…" upload instead so the file stays on their machine.

## Adding a new brand

Ask for (or read from the brand guide): named colors grouped as the guide groups them, which pairings are allowed (ink/ground), typefaces and whether they may be embedded, and any composition rules (like Savvy's two-secondary limit). Encode rules in the randomizer and presets, not just in prose.
