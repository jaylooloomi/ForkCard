# Mirror chrome · 鏡面鉻

Original procedural Three.js material #04. True metallic reflection rather than a static silver gradient. The equirectangular studio map has broad neutral panels, crisp softbox edges, a dark flag, and cool reflections. Low roughness and an isotropic circular micro-polish map distinguish this finish from #01 brushed titanium's rough directional grain; the edge is even more polished.

- Mobile maps: 256×128 RGBA studio and 128×128 RGBA polishing map; desktop: 512×256 and 256×256.
- Real MeshPhysicalMaterial with metalness 1, low roughness, environment reflection, slight clearcoat. No third-party textures, runtime network IO or canvas dependencies.
- Graphite ink, subtle cobalt accent and bright silver backing supply the non-WebGL fallback palette. The darker studio flag is intentionally narrow; actual varying reflection contrast requires GPU visual QA.
- On disposal the integration's core resource traversal owns both materials and the two reachable textures (surface and edge share one environment texture). No separate dispose callback.
- Focused deterministic map, dimensions, reflection contrast, physical-material contract and disposal tests included. Real GPU visual acceptance remains necessary and is not claimed.
