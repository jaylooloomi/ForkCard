# Lotus Petals (#36)

Original real 3D lotus petal with acutely tapered base/apex, broad blade, raised cupped shoulders, longitudinal curvature and gently asymmetrical roll. Procedural cream-to-pink pigment and curved longitudinal veins, matte double-sided standard material, seeded per-petal colors, organic descending paths and slow three-axis tumbling. Smooth shrinking at loop boundaries; motion-off and invalid time freeze last pose. Conservative transformed-vertex envelope keeps within host's decorative region, away from text/QR. No external assets, renderer changes, flash or additive bloom.

- Mobile: 7 petals, 224 triangles/petal = 1,568 triangles, 96² RGBA map. Desktop: 12 petals, 480 triangles/petal = 5,760 triangles, 160² RGBA map.
- One standard material and one instanced draw per face; core owns instance mesh/geometry/material/texture disposal.
- Actual host contract TypeScript and Node Three.js tests cover physical mesh shape, pigment/veins, mobile budgets, 1,080 layout/frame vertex samples, motion/seed/freeze, invalid dimensions and disposal.
- GPU compile/render appearance, real phone performance and physical QR scanner not verified.
