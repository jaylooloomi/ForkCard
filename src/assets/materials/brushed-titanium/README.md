# Brushed titanium

An original cool graphite/titanium panel with brushed horizontal machining tracks and a satin reflection response. Includes a brighter metal edge, high-contrast ivory ink and cyan accent colors, inspired by the repository's titanium concept (not copied assets).

- Deterministic procedural periodic albedo, roughness and tangent-space normal DataTextures.
- Physical metalness and roughness, 0.72 anisotropy, original small studio strip-light reflection texture (no external downloads).
- 128×256 maps on mobile, 256×512 on desktop, mipmaps, no canvas or network dependency. Approximately 0.6 MiB mobile / 2.1 MiB desktop raw map payload including mipmaps, excluding renderer-generated environment cache.
- Custom disposal releases four textures; caller disposes returned surface/edge materials.
- Test: deterministic/seed-sensitive maps, capped raster sizes, horizontal brush orientation, physical material properties and disposal.
- Visual acceptance pending actual Three.js GPU browser rendering; tests do not establish screenshot fidelity.

Lifecycle: the shared core disposes the reachable surface/edge textures and materials.
