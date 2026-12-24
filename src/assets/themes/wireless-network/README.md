# Wireless network

- Concept: Front: a slender mast with three sectors of panel antennas on a small hill at blue hour; its waves cross the sky, run down the grass and warm the windows of the village, while someone below looks up from a phone. Back: city, hills and coast with three masts, a low satellite and a train on a viaduct whose call is handed from mast to mast.
- Technique: One wavefront function in GLSL is shared by sky, land, water, walls and windows, so that every ring is the true crossing of a growing sphere. Rigid parts are welded per material; grass, trees, houses, city and beads are instanced. Each surface carries its own ink mask, and white arcs turn to blue ink where the sky has let go of a pale stock.
- Motion: Trains of five rings and a rest, light climbing the feeder, grass in the wind; on the back the train, the soft handover between two masts, ferry and satellite. Every frame is a pure function of time.
- Measured cost (desktop, whole card including shadow pass): front 127 draws / 247k triangles; back 154 / 388k. Scene alone: 43 / 157k and 59 / 196k, phones 73k and 104k.
- Provenance: original procedural work.
