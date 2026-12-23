# Obsidian · 黑曜石 (#18)

Natural polished black volcanic glass, not blackened steel. Seeded procedural microstructure uses broken, gently curved conchoidal shell-flow traces, subdued smoky mottling, rare tiny mineral flecks, and correlated micro-normal and roughness. The PBR response is nonmetal dielectric (IOR 1.50), with a shallow warm-brown absorption at its polished edge. An original neutral studio reflection map adds soft cool specular highlights and subtle warm rim light.

- Mobile: three 128×128 RGBA textures plus a 128×64 environment texture, no second transmission pass. Desktop: 256×256 surface maps and 256×128 env, modest transmission. No external textures, no external assets.
- Accessible opaque fallback: near-black background with ivory ink and warm sand accent. The QR retains the shared QR block and layout.
- Shared scene owns and disposes the materials and their four unique texture resources.
- Standalone tests: deterministic seeded maps, distinct shell flow, sparse flecks, optical response, palette contrast, resource ownership and texture size. Actual Three.js Node object/test validation, not an actual GPU render, QR scan, or mobile timing test.
