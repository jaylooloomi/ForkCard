# ForkCard art direction — the bar every visual must clear

ForkCard has three independent axes. **Material** is the physical card. **Theme** is a miniature animated world printed straight on that card, without a frame. **Effect** is atmosphere over the whole card. Any of the 216,000 combinations must look intentional.

Read before authoring: `src/assets/kit/*.ts` (the whole toolset), then the exemplars `materials/walnut`, `themes/coffee`, `effects/embers`. The kit is shared and read-only for asset authors.

## Definition of done (reject your own work until all are true)

**All** — recognisable in one second at 380 px wide without reading its label; one clear idea, one focal point; designed colour script (dominant, support, small accent), not default primaries; no z-fighting, clipping, seams, hard rectangle edges, moiré, floating objects or accidental intersections; motion is purposeful and layered (one primary, one or two secondary, one ambient), with ease and varied phase, loops without a visible pop, never flashes. Everything is a pure function of time.

**Material** — looks like a macro photograph of the real thing, *not* tinted noise: correct structure at three scales (whole-card composition, mid-scale pattern, micro grain), physically sensible roughness variation, relief at true scale (a card is 90 mm wide = 10 units, so 1 unit = 9 mm). Metals show shaped reflections; glass, resin and gems show depth (author parallax/thickness/caustics/fresnel in `glsl`, never `transmission`); textiles show thread construction. The text block (left 62 %) must stay calm: contrast ≥ 4.5 and `clutter` ≤ 6 measured by the rig (`--metrics`) on both faces. Keep the bold structure for the right, the edges and below the text; behind the text use the same material in a finer, flatter state. No speck, pit or flake there that could be read as punctuation, and no ornament that text can touch in any of the 8 languages (front text reaches x = 64 %, y = 12–70 %; back text x = 9–66 %, y = 8–57 %; back QR and its caption x = 66–96 %, y = 6–54 %). `background` is the average colour actually rendered. Bake ≤ 1.2 s desktop on a quiet core. Neighbours in the catalogue must be clearly different from one another (brass ≠ gold ≠ rose gold; the five papers each have their own construction).

**Theme** — a *place*, not a prop on a shelf. The front is the hero shot, composed for a tall stage (2.8 × 5.66) at the right of the card. The back is a panorama (9.4 × 2.31): a wide establishing shot with different staging. The ink runs a little beyond both and then dissolves into the bare stock, so there is never a frame, a patch or a straight edge: the objects themselves make the silhouette. Walls, curtains and far rows go through `w.air(…)`, `print.keep` sets how deep the subject reaches, and a glow plane must be fully transparent at its border. Check pale, mid and dark stock. Each needs foreground, subject, background and something in the sky/ceiling; motivated light (sun/lamp/screen/neon) with a warm–cool relationship; contact shadows; bevelled edges; believable proportions; detail that rewards zooming in (labels, stitching, screws, screens with real layouts); atmosphere (motes, steam, haze, bokeh) where natural. Hero fills 55–85 % of the frame and its silhouette is fully inside it. Subject detail comes from modelling, instancing and painted textures, not from bare spheres and boxes. Characters and animals need real anatomy, eyes with highlights, weight and idle life. Vary time of day, palette, camera height and the shape of the printed silhouette between themes; do not reuse the coffee look. No real brands, no readable words except simple generic glyphs.
Budgets (scene objects, before shadows): ≤ 130 draws / 260 k triangles desktop, ≤ 115 / 130 k mobile; use `scatter` and `seg`. ≤ 4 lamps.

**Effect** — clearly visible on pale *and* dark stock (rig `visible` ≥ 2 on both `paper-studio` and `obsidian`, except deliberately quiet ones ≥ 1.2) and beautiful in both; full-bleed composition with depth layers (near/large/soft, mid, far/small) and real physics (gravity, drag, turbulence, inertia, tumbling); lit and shaded form, not flat stickers; density breathes; copy area is masked by the host, never fight it. ≤ 8 draws. No uniform random sprinkle, no worm-like iso-lines from raw noise, no visible grid.

**The technology series** (numbers 51 to 60 on every shelf) — for the cards of chip makers, manufacturers and software companies, where calm is the luxury. Materials: even, engineered surfaces with one exact detail at the edge or the right, lowest `clutter` of the catalogue. Themes: one precise hero, much empty stock, a neutral palette with a single accent, architecture and light instead of props; generic objects only, no brand, logo or product that somebody could name. Effects: thin, slow, near the edges, and still handsome at half strength, because the strength slider will be used. They must also look right beside the first fifty.

**Strength** — the host multiplies an effect's opacity by the visitor's strength (0 to 100). Do not write a second fade into the effect, and check it at 50: it must look like a quieter version of itself, not like a broken one.

**The page around the card** — it is the room the card stands in, not an interface with a card in it. One light: the theme's. One face for titles, one for everything you operate. Two colours beside the room: `--lamp` for what matters, `--ink` for the rest; cinnabar belongs to the seal alone, and the seal appears once per page. Nothing decorative that is not made of the card's own world, film, stock or print. A new theme needs its room, its two pictures and its light: `node scripts/qa/plates.mjs <out>`, then `python scripts/prepare-site-assets.py rooms <out>/wide <out>/tall`.

## Rig
```sh
node --experimental-strip-types --no-warnings scripts/qa/shoot.mjs OUT.png materials:walnut,oak --t coffee --w 480 --cols 3 --metrics
… OUT.png themes:law --face both --w 900 --cols 1 --times 2,5       # look closely
… OUT.png themes:law --w 1000 --cols 1 --crop 0.66,0.02,0.98,0.98    # zoom into the front scene
… OUT.png '[{"m":"paper-studio","t":"coffee","e":"snow","time":3},{"m":"obsidian","t":"coffee","e":"snow","time":3}]' --w 700 --cols 2 --metrics
ASSETS=themes/law,themes/finance node --experimental-strip-types --no-warnings --test tests/visual-contract.test.mjs
node_modules/.bin/tsc --noEmit
```
It draws the shipping scene host on the CPU; needs the dev server at 127.0.0.1:5173. An item is finished only after you have looked at a render of its final code at ≥ 800 px and at thumbnail size, on both faces, at two times.

## Module layout
`src/assets/<axis>/<id>/index.ts` (default export, `satisfies` the contract type, imports with explicit `.ts`), plus `README.md` of 3–6 lines: concept, technique, motion, measured cost, provenance “original procedural work”. No other files. TypeScript must be strip-only compatible (no parameter properties, enums, namespaces). No DOM, timers, network, `Math.random`, or image files.
