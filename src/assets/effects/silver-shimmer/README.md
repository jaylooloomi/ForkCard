# Silver shimmer

**Concept.** Two sheets of drawn silver wire undulate through each other.
**Technique.** One shader draws both sheets analytically (pinch, turn-over, per-wire cylinder shading, screen-space antialiasing against moiré) with soft card shadows, plus needle glints.
**Motion.** Primary: the wave; secondary: highlights run along the wires; ambient: glints. Pure function of time.
**Cost.** 2 draws, 118 triangles on desktop; 2 / 72 on mobile.
**Provenance.** Original procedural work.
