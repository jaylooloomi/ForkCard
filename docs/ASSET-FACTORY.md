# ForkCard asset factory — 150 independently verified assets

Three axes, one dynamic module per new asset. The inventory has 143 independent dynamic modules and seven original built-in selections, each with independent tests and provenance. See `src/assets/catalog.ts` for the exact board order/IDs (50 each). 125,000 is the theoretical Cartesian product, not a claim of verified combinations. Run `npm run assets:list` for the actual inventory (legacy / module available / planned). A module is selectable when shipped and tests/build succeed; visual verification remains separate.

## Module layout
```
src/assets/
  contract.ts                shared interfaces — coordinator only
  catalog.ts                 150 board slots, stable IDs — coordinator only
  loader.ts                  lazy Vite import discovery, no worker-edited index
  runtime.ts                 safe placement, lifecycle, shared disposal
  materials/<slug>/index.ts  MaterialAsset
  themes/<slug>/index.ts     ThemeAsset
  effects/<slug>/index.ts    EffectAsset
  …/<slug>/README.md         original/licensed provenance, visual brief, budget, limits
  …/<slug>/asset.test.ts     optional per-asset tests, also .mjs
```

Supported legacy selectors: `paper-studio`, `ai-robots`, and effects `none`, `fire` → `embers`, `rain`, `particles` → `golden-dust`, `sakura`. Existing forks continue to render. No placeholder folders or fake "implemented" flags. Files are original procedural work unless documentation identifies a compatible license, author and included notice. No copied game assets, unlicensed images, tracking, remote URL requests, script side effects, credentials, personal profile changes, dependency edits or network fetches inside modules.

## Contracts
Each `index.ts` exports one default module using `satisfies` against the typed interface from `../../contract`. ID must equal folder slug, kind match its axis. Deterministic seed, create separate owned objects for front/back. No timers, requestAnimationFrame or global DOM input. The host calls update with seconds and reduced-motion flag, frees Three geometry/material/texture once, and stops on disposal. Optional dispose is only for unreachable/custom resources ; the host also frees InstancedMesh-owned buffers; no double-disposal of reachable textures or material.

* Material provides genuine Three.js physical material and optional edge material; CSS palette `ink`, `accent`, `background` are six-digit hex, with high contrast. Host renders substrate separately, including the whole physical 90:54 card; themes do not replace substrate. Texture budget ≤512×512 mobile per map; prefer procedural textures, reusing maps.
* Theme creates a separate THREE.Group within given safe world bounds and updates poses. ≤75 draw calls and 25k triangles mobile, no overlapping printed copy or QR; original high-quality recognizable geometry, no single placeholder plane. All scene Z values and X/Y bounds tested with animation. Motion=false gives still pose.
* Effect creates a separate group within the provided broad canvas-safe effect bounds, with deterministic seeded motion. The host applies a soft opacity mask over printed typography and QR; effect geometry is composed in an independent full-card overlay; flame spans the lower edge and volcanic eruption retains a broad airborne field. Prefer InstancedMesh, ≤80 particles mobile, ≤8 airborne draw calls; hide or freeze under reduced motion, no flashing, no changes to printed text, links or QR.

## Work queue (worker-isolated)
1. Coordinator assigns exactly one uncompleted ID; each worker owns only its directory and works in separate checkout/staging folder against current main. No writes to shared contract/registry, profile, README, Pages or another worker's files.
2. Worker checks type, actual scene object behavior, finite geometry, determinism, bounds and motion; writes README (license, measured budgets, checks, explicit GPU limitations); reports files/commit and a preview. Do not mark work done if untested.
3. Integrator checks current HEAD, copies only declared paths without overriding concurrent work, runs all tests/build; compatible validated assets can be grouped into one fast-forward connector submission to minimize repeated approvals. If a branch directly changed, rebase/recheck expected SHA; no force-push. CI runs npm test + build before Pages. Broken module stays out, return failure/retry evidence to queue.
4. Verify exact commit deployment; use preview links below. Record visual acceptance only when a real GPU render, mobile portrait and face transition, QR readability and actual asset dimensions are observed. Keep incomplete assets explicitly planned; do not count source-only tests as visual acceptance. User asked 150 independent asset jobs; concurrency cap is limited to available workers so use durable batches with per-ID ownership and resume list. Avoid repeatedly retrying permission gates.
5. Queue status is derived from committed modules and receipts, not guesses. Continue with next planned ID as a worker becomes available; code-ready assets and actual visual QA are distinct states.

## Test a combination
Edit profile.json in your own fork or use non-persistent preview query (no profile editing):
`?preview=1&material=brushed-titanium&theme=pets&effect=underwater-bubbles`
Only installed module IDs/legacy aliases are accepted; unavailable IDs fall back to today's defaults. The preview is a URL read only and does not publish new personal data. Displayed edition labels name the actual selected axis. If WebGL is unsupported, the accessible card shows its **labeled** 2D preview, not a pretend renderer. Do not label a custom asset validated on fallback.

Required integration checks: `npm test`, `npm run build`, `npm run assets:list`, profile and QR untouched, at least one new combination rendered in supported browser at 390×844 and 1440×900. Check default/legacy profile regression, selected variant front/back, reduced motion, QR quiet zone and actual scanning, mobile edge curl, memory cleanup on pagehide. Real visual QA can remain a documented limitation where GPU is unavailable.
