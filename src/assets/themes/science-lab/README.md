# Science lab

Original Three.js research-laboratory vignette: a curved optical microscope with objectives and adjustable focus indicator, layered specimen stage, a glass beaker with teal liquid and instanced seeded air bubbles, an Erlenmeyer flask with amber reagent, test tube rack, and a lit instrument trace. Rounded enamel, machined steel, rubber, glass and liquid use distinct physically-based materials. All geometry is procedural: no external assets, data or runtime network calls.

The miniature fits the caller's reserved non-text/QR bounds for both portrait and landscape layouts. Motion is gently coordinated and stops at a deterministic pose when reduced motion is requested. Resources are reachable from the returned group for disposal by the core. Transparent glass uses single-pass thin-wall rendering to limit mobile cost; this is a stylized optical approximation, not physically exact refraction.

Run `node --experimental-strip-types --test src/assets/themes/science-lab/asset.test.mjs` for targeted geometry, bubble containment, deterministic animation, resource lifecycle and budget tests. Real WebGL visual validation remains a separate requirement; no GPU screenshot is claimed.


Face redesign: front uses a dedicated original hero scene in front.ts (not the back scene resized). Back preserves the original detailed scene and its animation. Both use the host protected composition bounds. GPU visual acceptance remains separate.
