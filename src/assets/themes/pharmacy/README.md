# Pharmacy (`pharmacy`, theme 13)

Original Three.js miniature apothecary packaging station: varied lathed amber bottles with genuine shoulder/cap shapes and radial ribbing, generic geometric labels, raised porcelain counter, precisely molded blister sheet with transparent domes and capsules, compact scale with brushed pan and animated sample tray, blank packet. Labels are abstract; the vignette depicts no real medicine, person, clinical records, or medical advice.

- Reserved artwork bounds: scale/center in the supplied rectangle, independent of face and orientation; verified over desktop/mobile and front/back motion.
- Mobile: lower geometry segmentation, instanced bottle ribs/pill capsules/blister domes; no video, downloaded textures, or external assets. Stable reduced-motion pose and seed-specific deterministic time-based motion; no per-frame geometry allocation.
- Cleanup: group-owned geometry/material disposed by shared Three.js runtime.
- Verification: focused Node runtime tests against actual Three.js, strict TS check against actual shared contract; GPU visual render and real device timings are not verified.
