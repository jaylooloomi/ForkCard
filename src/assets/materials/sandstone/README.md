# Sandstone (#49)

Original warm sandstone made from subtly warped sediment beds, jittered mineral sand grains, recessed intergranular pores and varied ochre cement. Bedding is predominantly horizontal, rather than the irregular paste of concrete or larger crystals of granite. Uses opaque Three.js MeshPhysicalMaterial with correlated procedural albedo, roughness and normal maps, and a separate rougher cut edge. No external images.

Mobile textures are 128² face and 64² cut edge (240 KiB RGBA before mipmaps). Text and fallback palettes have high contrast; shared renderer owns material and texture disposal. Independent regression checks bedding direction, grain/pores, seed determinism, contrast, mobile texture budgets and disposal. Actual GPU appearance, phone frame time and physical QR scan are not verified.
