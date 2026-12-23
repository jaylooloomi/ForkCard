# Washi paper / 和紙 (Material #33)

A kozo-inspired handmade Japanese paper: long, tapered cubic Bézier bast fibres with softly antialiased coverage are laid into uneven ivory pulp. Overlaps drive both pigment and physical microrelief; the dry matte sheet uses restrained specular and a subtly fibrous sheen. A separate cut-edge map suggests thin sheet layers and compressed long fibres. This is opaque paper with translucent-looking fibre pigment rather than expensive full-surface optical transmission.

- Original procedural maps, no external assets.
- Seeded face maps 128² mobile / 256² desktop; edge maps 64² mobile / 128² desktop. Three mipmapped RGBA maps per surface.
- Dark charcoal type, muted moss accent and ivory fallback. Source-map contrast measured; text/QR contrast on a real lit GPU, camera scanning and mobile performance remain unverified.
- Resources reachable through materials for core-owned disposal.
- Tests: strict TypeScript against shared asset contract and node --experimental-strip-types --test asset.test.mjs using actual Three.js. GPU visual acceptance pending.
