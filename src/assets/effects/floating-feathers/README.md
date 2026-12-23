# Floating Feathers (#32)
Original procedural, gently falling asymmetrical feathers: tapered curved physical vane geometry, an unbarbed quill and warm ivory central rachis, fine generated splayed barbs and barbules, subtle pale neutral colour variation. The actual Three.js meshes tumble and drift slowly with distinct seeded lanes/depth; conservative 3D bounding spheres keep every rotating vertex within the host's reserved region. Scale eases in/out at loop boundaries to conceal recycling.

- One instanced draw; 7 mobile feathers / 12 desktop.
- Mobile mesh 520 triangles per feather, 3,640 total; desktop 840 triangles per feather, 10,080 total.
- One 64x128 (mobile) / 96x192 (desktop) procedural RGBA texture with mipmaps.
- Reduced-motion and non-finite time freeze the last valid pose; no flashes.
- Every geometry, material, texture and instance buffer is reachable by the host's resource disposal.
- No external assets or network calls. Original module, not a recolour or use of another effect.
- Strict actual TypeScript contract + Node/Three.js tests cover anatomy and geometry, 1,080 sampled frame/layout bounds, deterministic movement and cleanup. GPU appearance, frame-rate, physical phone and QR-camera scan not verified.

