# Fine grid

**Concept.** An engineer's grid scored into the card: 1.8 mm cells, a cross at every ninth millimetre, so it closes exactly on all four edges. It stays unseen until one slow raking light finds it.
**Technique.** One shader: box-filtered hairlines, each with a lit and a shaded wall that turn with the lamp; crosses grow and take the orange accent as it reaches them; ruler ticks at the rim show where it stands. Below the resolution of a cell only the squares remain, so thumbnails have no moiré.
**Motion.** Primary: the lamp drifts on a slow closed path; secondary: crosses open and close; ambient: the rulers brighten beside it. Pure function of time.
**Cost.** 1 draw, 2 triangles on desktop and mobile.
**Provenance.** Original procedural work.
