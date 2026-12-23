# IC Design / IC 設計

An original Three.js miniature fab inspection bench: physically modeled silicon wafer,
procedural seeded lithography/oxide pattern, keyed vacuum chuck, ceramic flip-chip,
metal leads and gold trace leadout, and moving optical metrology bridge. The rotating
wafer, inspection sled and scan stripe use deterministic analytic animation. The visual
composition is bounded separately from the card's actual identity text and QR.

No external assets or logos. The mobile variant halves the wafer texture resolution
and ring geometry segments; repeated contacts/traces use instancing. It supports
the common reduced-motion contract and leaves resource traversal/disposal to the core.
GPU/WGL visual rendering is not asserted by Node geometry tests.

Verification: strict TypeScript with the coordinator's factory contract; 2/2
Node/Three.js tests over 4 front/back mobile and desktop safe rectangles at 300
time samples per rectangle. Computed mesh draw count 27 and triangle count
3,360 mobile / 7,056 desktop (excluding any renderer shadow passes). Confirmed
seeded texture/animation, reduced motion, finite input, and resource disposal.


Face redesign: front uses a dedicated original hero scene in front.ts (not the back scene resized). Back preserves the original detailed scene and its animation. Both use the host protected composition bounds. GPU visual acceptance remains separate.
