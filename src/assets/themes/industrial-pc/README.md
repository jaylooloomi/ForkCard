# Industrial PC (#07)

An original miniature industrial automation bench. A rugged fanless edge computer mounts on a DIN rail beside a hardened diagnostic HMI. Extruded thermal ribs, recessed shielded Ethernet/USB/serial ports and contacts, screw terminal block, machined front plate, fasteners, and power/network indicators are actual Three.js geometry. The HMI displays a procedural waveform and channel status lights; it does not claim to represent real machine data.

- Original geometry and procedural visuals exclusively; no assets, logos, or network dependency.
- Anodized aluminum, polished steel, intentional contrasts and modest lighting/emissive indicators.
- Deterministic seed-dependent waveform; reduced motion is stable and stops all dynamic updates.
- Layout strictly scales to host-provided artwork bounds and never draws identity copy or QR.
- Estimated mobile draw calls: 33; triangle instances: 2,380. Hardware details are instanced; no per-frame allocations to construct geometry or material.
- Host owns all reachable geometries, materials, and instanced mesh resources; no hidden resources.
- Strict typecheck against the actual module contract and 3/3 Three.js CPU runtime tests passed. Front/back portrait/landscape at 480 sampled frames, hardware presence, animation determination, disposal. GPU visual acceptance, shadows, reflectance, and live mobile FPS remain unverified.

Module directory owns only these implementation, test, and README files.


Face redesign: front uses a dedicated original hero scene in front.ts (not the back scene resized). Back preserves the original detailed scene and its animation. Both use the host protected composition bounds. GPU visual acceptance remains separate.
