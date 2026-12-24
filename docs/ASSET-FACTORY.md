# ForkCard asset factory — 150 isolated assets

Three independent axes, one dynamic module per asset: 50 materials, 50 themes, 50 effects (49 modules plus `none`). `src/assets/catalog.ts` fixes the order and IDs. 125,000 is the number of possible combinations, not a claim that each one was reviewed. `npm run assets:list` prints the actual inventory.

The look, budgets and definition of done are in [ART-DIRECTION.md](ART-DIRECTION.md). Read it before you add or change an asset.

## Layout
```
src/assets/
  contract.ts                shared interfaces
  catalog.ts                 150 slots, stable IDs
  loader.ts                  lazy Vite import discovery
  runtime.ts                 placement, text/QR mask for effects, lifecycle, disposal
  kit/noise.ts               deterministic noise, fbm, cells, colour ramps
  kit/surface.ts             bakes a material's colour, relief and roughness maps
  kit/studio.ts              the light-tent reflection every material shares
  kit/world.ts               miniature worlds and the way they are printed on the stock
  kit/fx.ts                  whole-card effects that adapt to pale and dark stock
  materials/<slug>/index.ts  MaterialAsset
  themes/<slug>/index.ts     ThemeAsset
  themes/<slug>/person.json  whose card it is while the profile is still the sample
  effects/<slug>/index.ts    EffectAsset
  …/<slug>/README.md         concept, technique, motion, cost, provenance
  swatches/                  appearance-menu thumbnails, rendered from the assets
```

Old selectors still work: `fire` → `embers`, `particles` → `golden-dust`.

## Contract
- `index.ts` has one default export that `satisfies` its typed interface. The ID equals the folder name and the title equals the catalogue title.
- Everything is original procedural work and a pure function of time and seed. No image files, network, timers, DOM input or `Math.random`.
- Front and back are created separately and own their objects. The host disposes geometry, materials and textures once.
- A material supplies the surface, edge, `ink`, `accent` and `background`. `background` is the average colour really rendered, because it also fills the QR quiet area.
- A theme is printed on the bare stock, right of the text on the front and below it on the back, each with its own staging. It has no frame, and its ink ends before the text begins.
- A theme brings the person who would choose it: a profession that meets the picture, in eight languages, every field one line long. People, firms and addresses are invented; telephone numbers are `+1 NNN-555-01NN` and mail ends in `.example`. After a change run `scripts/prepare-card-fonts.py --people-only`, so that East Asian names keep their typeface. `tests/sample-person.test.ts` checks all of it.
- An effect spans the whole card. The host dims it behind the printed text and removes it behind the QR code.

## Checks
```sh
node scripts/qa/serve.mjs                    # review server on 127.0.0.1:5173, no hot reload
node --experimental-strip-types --no-warnings scripts/qa/shoot.mjs out.png themes:law --face both --w 900 --cols 1 --metrics
ASSETS=themes/law node --experimental-strip-types --no-warnings --test tests/visual-contract.test.mjs
node --experimental-strip-types --no-warnings scripts/qa/swatches.mjs themes   # refresh the menu thumbnails
npm test && npm run build
```
Source tests prove structure, bounds, budgets and determinism. They do not prove that an asset looks good: look at a render of the final code, with real text on it, before you accept it.

## Try a combination
`?preview=1&material=brushed-titanium&theme=pets&effect=underwater-bubbles` previews a combination without editing the profile. Unknown IDs fall back to the defaults. Without WebGL2 the page shows a labelled 2D preview instead.
