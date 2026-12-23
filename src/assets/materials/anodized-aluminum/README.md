# #05 Anodized aluminum
Original code-generated graphite blue/gray aluminium, following the board's satin swatch. Sealed dielectric oxide represented via MeshPhysicalMaterial clearcoat over tinted conducting substrate; fine periodic bead-blast pits and subtle directional machining create microtexture. A clean bright-metal edge contrasts the dyed face. Procedural studio reflection; no external assets or network dependency.

Mobile 128² color/normal/roughness textures + 128×64 equirectangular environment, desktop 256² maps. Deterministic seeded textures; no runtime drawing or animation. All textures attached to materials and disposed once by the host, with a shared environment per card instance. HTML ink/background are high contrast.

Tests cover seed variation and bounds, physical properties, colors, texture budget and resource lifecycle. GPU render / visual fidelity not confirmed in this environment.
