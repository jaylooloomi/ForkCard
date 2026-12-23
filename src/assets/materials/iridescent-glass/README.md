# Iridescent Glass (#14)

An original dichroic glass material with the angle-dependent color of a thin oxide optical coating. The two grayscale, seeded maps model thickness variations and faint polishing drift; no static RGB rainbow or third-party image is used. Three.js MeshPhysicalMaterial's actual iridescence calculation shifts the hue with the light and viewing angles. The optical layer spans 110–435 nm, on a pale blue-green glass, with a polished lightly tinted bevel and neutral synthetic studio stripboxes. Mobile uses two 64x64 maps, a small shared 128x64 environment, lower transmission, and a non-transmissive edge. Accessible fallback provides dark ink on pale glass; QR retains its own opaque quiet zone.

Tests check repeatability, smooth bounded values, physical properties, map sizes and contrast, and shared resource cleanup. This is CPU/material-object verification, not a real GPU or mobile visual acceptance. All assets procedural and original.
