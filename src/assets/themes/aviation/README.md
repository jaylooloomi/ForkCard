# Aviation (theme #37)
Original procedural Three.js miniature civil passenger aircraft at a fictional runway. It depicts no airline logo, identity, navigation instructions or military equipment. A closed lathed fuselage, tapered swept closed airfoils, raised rounded cabin and angled cockpit glass, annular turbine nacelles with recessed animated fan faces, actual extended tricycle undercarriage, colored position lights, inset asphalt, threshold markings and instanced runway lights form the model. Subtle time-derived taxi drift and fan motion stay in the allocated art region; reduced motion freezes the entire scene in a deterministic pose.

- Factory implements the actual shared `ThemeAsset` contract; all geometries/materials are reachable from the returned group and owned by host disposal.
- Original procedural geometry; no external media or fonts.
- 42 estimated mesh draws (including instancing), 16,124 mobile triangles and 41,148 desktop triangles.
- Independent strict TypeScript check against the real contract and two actual Three.js Node tests passed; front/back portrait/landscape five layouts ×240 sampled animation frames within reserved safe bounds; deterministic seed, time, reduced motion and disposal checks pass.
- Real hardware GPU appearance, phone frame timing, and camera QR scan **not verified** here.

The integration coordinator can copy this folder as `src/assets/themes/aviation/`. Run the repository's existing aggregate test/build; no changes outside this own asset directory required.



Face redesign: front uses a dedicated original hero scene in front.ts (not the back scene resized). Back preserves the original detailed scene and its animation. Both use the host protected composition bounds. GPU visual acceptance remains separate.
