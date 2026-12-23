# Factory Automation / 工廠自動化

Original miniature Three.js pick-and-place transfer cell. Two belt sections have
physical rollers, moving treads and safety markings; the servo robot has articulated
links, bolted joint bearings, a flexing cable, wrist and pneumatic jaws. Analytic
two-link inverse kinematics and a vertical wrist counterrotation keep the gripper
upright. A raised keyed billet enters one conveyor, is actually carried by the
gripper, then is placed and exits the other conveyor. Controller housing and a
tri-color status tower indicate the transfer phase.

Uses only the supplied artwork-safe bounds, no external geometry or trademarks.
Seeded phase; reduced motion holds a deterministic mid-cycle pose. All reachable
materials and geometry are owned and disposed by the core. No independent event loop.
See focused tests for actual Three.js geometry, end-effector contact, bounds,
seed/reduced motion and disposal. Not a GPU appearance or device performance capture.


Face redesign: front uses a dedicated original hero scene in front.ts (not the back scene resized). Back preserves the original detailed scene and its animation. Both use the host protected composition bounds. GPU visual acceptance remains separate.
