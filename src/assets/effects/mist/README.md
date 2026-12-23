# Mist · 薄霧 (#12)

A restrained, cool silver/blue-gray ground haze in three distinct translucent strata: a low dense ground ribbon, a gently bending mid-layer and a thinner distant veil. The shader uses seeded interpolated noise, broken ribbon envelopes, horizontally elongated density, soft edge masks and a continuous periodic flow. It intentionally avoids the rising lobes of smoke, sky-scale cloud shapes and harsh particle streaks.

* One procedural Three.js plane / one draw call per face (two triangles, no textures, postprocess or extra lights). Mobile uses two noise octaves rather than three.
* Host artwork bounds contain the complete plane with a small inset on both faces; shader opacity fades near its edges and is capped at 0.40, keeping card text and QR separately clear.
* Phase is seeded/face-specific via the spatial field and uses periodic trigonometric advection, with no visible time-reset implied by the math. Pause/reduced motion freezes its phase.
* The host owns its reachable geometry and material; there are no unmanaged textures or custom disposal callbacks.

Verification: strict TypeScript against the shared contract, real Three.js object/geometry runtime tests for draw budget, shader parameters, 1,440 layout samples, determinism, looping, reduced motion and disposal. Actual GPU shader compilation, appearance and device frame rate remain unverified.
