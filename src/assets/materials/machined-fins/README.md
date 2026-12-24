# Machined fins · 散熱鰭片

- **Concept:** A heat sink as a card: a calm plate of satin dark silver, and 46 slots cut with one end mill at one pitch, below the copy and through the last third.
- **Technique:** One analytic distance field in GLSL gives slot, round end, broken arris, lit right wall and shadowed floor; wall and floor shift with the look, so the cut has real depth. Each layer is weighted by the share of the pixel it covers, which keeps the tone and avoids moiré at small sizes. Relief stays out of the bake, so a theme prints cleanly across the fins. The back stops every slot below copy and QR code.
- **Motion:** One soft light rolls across the comb.
- **Cost:** one 1152×720 bake (768×480 mobile), three textures, one draw, no transmission.
- **Provenance:** Original procedural work.
