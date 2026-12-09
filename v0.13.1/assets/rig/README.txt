First-person art
================

The four moment-to-moment sprite sequences are original image-generated
game art, not imported from another game. Each is a 192 x 128 transparent
PNG, registered to a common bottom edge at one scale within that sequence.
No damage, magic, trails, camera movement, or bow projectile is baked in.

Weapon frames: <key>-idle, -windup, -release, -recovery.
Keys: iron-sword (worn shortblade), tempered, balanced, iron-knife,
boar-spear, quarry-maul, hunting-bow.
Hands: cast-hands-ready, -charge, -cast, -recover.

Art brief (built-in image generation): first-person view from the player's
wrist, realistic proportions, pigmented and dithered late-1990s fantasy
game art, worn brown leather forearm protection, visibly wrapped fingers,
muted materials, genuine transparent cutouts. One original subject per
2 x 2 sheet: battered iron shortblade, straight tempered sword, curved
hanger, simple iron knife, boar spear, stone-headed maul, yew hunting bow,
or pair of bare casting hands. Each pose occupies a separate quadrant.
No lettering, frame, backdrop or colored effects. Spell posture changes
from cupped to spread to reaching and back. The bow was registered with
quadrants 0, 2, 3, 1 to place the visible draw before the open-hand
release.

Run scripts/register-first-person-atlas.py with an RGBA source sheet and
key to compile; it preserves empty space, clears faint generation fringe,
and registers the visible wrist baseline before resampling. Optional
split and order arguments accommodate slightly uneven output grids.
The old per-item 128 x 160 images and old casting sprites remain fallback
assets; regenerate those with node scripts/draw-weapon-rig.mjs.
