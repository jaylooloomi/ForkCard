# V0.1 verification record

- `npm test`: seven tests passed, including default fork-owner and custom QR decoding, safe HTTPS links, language coverage, swipe direction/threshold, supported material/theme and effect defaults.
- `npm run build`: TypeScript and Vite production bundle completed successfully. Assets are relative for GitHub Pages project paths.
- 3D robots, lighting, paper relief and effects are actual Three.js scene geometry and animation, not the design image as a page background. The non-WebGL fallback uses independently authored SVG and clearly labels itself as a 2D preview.
- Visual 1:1 comparison and live 3D animation are **not yet accepted**: the cloud browser cannot be assumed to have a working WebGL context. Local preview connection could not be established during this verification. Responsive/gesture source checks and unit tests are not a replacement for real GPU/device testing.
- Public Pages deployment still requires repository Pages source configuration and a successful workflow. Verify the actual URL before calling it live.
- Only Paper Studio + AI robot theme are implemented in V0.1. Optional effects: none, fire, rain, particles, sakura; effects are intentionally omitted from the 2D fallback. The conceptual material/theme catalog is not a set of implemented renderers.

## Portrait and paper-curl revision

- Mobile card: portrait 76svh and 94vw, typography above dedicated artwork, QR panel in reserved blank space. Full-resolution QR bitmap defaults decode at simulated 60, 70 and 148px output widths.
- WebGL turn: transient 54×12 subdivided Three.js plane, moving diagonal cylindrical fold, recalculated normals, captured live card faces. Horizontal drag controls deformation; incomplete gestures return to the anchored face. Reduced-motion switches immediately. WebGL-disabled preview uses a CSS curved-edge reveal rather than rigid rotation.
- Added original joint plates, chest inset, ear rings, layered edge, multiscale cotton fibers. Eight explicitly localized personal profiles (names, company, position, headline and tagline).
- Automated tests and production build pass. Browser/GPU visual fidelity and live physical-device QA still required; this is not 1:1 visual acceptance.
