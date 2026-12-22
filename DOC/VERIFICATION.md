# V0.1 verification record

- `npm test`: seven tests passed, including default fork-owner and custom QR decoding, safe HTTPS links, language coverage, swipe direction/threshold, supported material/theme and effect defaults.
- `npm run build`: TypeScript and Vite production bundle completed successfully. Assets are relative for GitHub Pages project paths.
- 3D robots, lighting, paper relief and effects are actual Three.js scene geometry and animation, not the design image as a page background. The non-WebGL fallback uses independently authored SVG and clearly labels itself as a 2D preview.
- Visual 1:1 comparison and live 3D animation are **not yet accepted**: the cloud browser cannot be assumed to have a working WebGL context. Local preview connection could not be established during this verification. Responsive/gesture source checks and unit tests are not a replacement for real GPU/device testing.
- Public Pages deployment still requires repository Pages source configuration and a successful workflow. Verify the actual URL before calling it live.
- Only Paper Studio + AI robot theme are implemented in V0.1. Optional effects: none, fire, rain, particles, sakura; effects are intentionally omitted from the 2D fallback. The conceptual material/theme catalog is not a set of implemented renderers.
