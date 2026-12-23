# Galaxy Dust (#43)

Original Three.js decorative animation: a miniature two-arm logarithmic spiral with diffuse deep teal/violet dust, ivory stellar core, sparse softly glowing pinpoints, and slow 126-second reversible precession. Dust and stars share the same seeded coordinate frame; they turn together rather than behaving like generic randomly floating particles. Normal alpha compositing is capped at .43 with no strobe, rapid twinkle or flash.

- One transparent draw / 2 triangles; no external textures. Mobile uses 2 noise layers and a 20-cell stellar grid rather than 3 layers and 29 cells on desktop.
- Host-provided safe rectangle is inset; both faces and both device paths are supported. Reduced motion freezes phase; no autonomous RAF, subscriptions or unmanaged resources.
- Validation: strict TypeScript against actual asset contract, and 4 focused actual Three.js Node tests covering 1,800 layout/time samples, seed/face determinism, smooth periodic phase, reduced motion and exact host disposal.
- GPU shader compilation, visual quality and physical-phone frame rate/QR scan were not verified by the Node tests.
