# Law (`law`, theme 14)

Original procedural Three.js miniature legal study: beveled walnut desk, three leather-bound folios with gilt raised spine bands and page-edge rulings, antique brass balance scale with lathed bowls, articulated beam and suspended pans, open curved folio with nonsemantic geometric faux print, and pen. The scale pivots gently around level and its pan carriers counter-rotate to stay horizontal; ribbon bookmark drifts subtly. No legal advice, real document data, branding, external assets, or private information.

- Contract: `ThemeAsset` and reserved layout. The shared runtime owns geometry/material disposal. No independent global edits.
- Mobile: reduced radial subdivision, instanced gilt spine bands and fine page-edge details, bounded motion and stable low-motion composition.
- Verification: TypeScript strict check against actual contract, real Three.js Node tests for five front/back/mobile/desktop layouts, 240 samples each, balance pivot and counter-rotation, deterministic updates, invalid/low-motion values, and resource cleanup. GPU rendering quality and real device timing not tested.
