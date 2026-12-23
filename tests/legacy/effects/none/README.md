# #01 · None — legacy intentional effect-off option

This option intentionally draws no decorative effects. It is a valid effect, not a placeholder. Do not install a duplicate `src/assets/effects/none/index.ts`: the catalog's legacy `none` entry is selectable and the actual host returns no effect factory. Existing card relief and selected theme remain visible (and may animate when allowed).

## Independent QA

`asset.test.mjs` follows the actual local QA source's catalog loader, scene constructor, effect builder and main face-switch/locale wiring. It uses real Three.js scene graphs, geometries, materials and resource disposal; only the WebGL renderer, browser canvas, animation scheduling and ResizeObserver are instrumented substitutes. Vite's real SSR module loader is exercised, not a duplicate registry.

With this folder at `tests/legacy/effects/none/` inside the integrated ForkCard checkout:

```sh
node --experimental-strip-types --test tests/legacy/effects/none/asset.test.mjs
```

From an isolated staging directory, set `FORKCARD_TEST_ROOT` to the verified integrated checkout.

- Catalog availability, default selection, invalid-effect fallback, no custom effect factory returned.
- Actual legacy effect builder creates zero drawable objects, zero reachable effect resources and no particle motion in both faces, both mobile and desktop branches, with motion on/off over sampled times. Actual rain is a positive control (12 mobile / 24 desktop draw objects).
- Actual scene constructor creates intentional theme artwork but reports `renderedEffect=false` for both faces; no new effect draw object appears on repeated active-face and motion toggles. One RAF subscription and ResizeObserver per face; inactive face does not render on a scheduled tick; disposal cancels RAF, disconnects observers, and releases reachable scene resources exactly once.
- Actual face-switch function routes activation to existing scenes. Source AST checks locale update is text-only, and the boot function omits the `none` effect title from the edition label. This is not an end-to-end browser locale/curl or mobile QR test.

Result: **4/4 tests passed**, independently executed against `forkcard-catalog-local-qa` on Node 24.24.0. No production code change was required. Real WebGL rendering, browser paint, mobile device frame rate, physical QR scanning and user-visible visual acceptance remain unverified.
