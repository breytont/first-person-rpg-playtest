Sentinel sprite import test. Four original generated poses: idle, wind-up,
recovery, and down. Each transparent PNG uses a 124 x 144 canvas, centered
pivot, common source scale, and baseline row 142. These are front-facing
billboards, not a directional set. See scripts/register-sprite-sheet.py.
The other characters retain procedural placeholder sprites.

Crawler import test: matching four front-facing poses at the same fixed
124 x 144 bounds, centered and baseline-registered. This sheet used a
higher alpha cleanup threshold to remove isolated fringe. Character
sprite choices are placeholders, not approved canon.

Fieldwork playtest atlas files (built-in image generation, original art):
- town-cast.webp: 5 x 2 tiles, 76 x 104 each. All figures are isolated cutouts.
  Prompt: original realistic-proportioned late-1990s medieval pixel sprites,
  ten roles (provisioner/smith/two guards/courier/steward/two civilians/
  quartermaster/keeper), front-facing with boots on a shared baseline,
  transparent background.
- frontier-foes.webp: 4 x 3 tiles, 96 x 96 each. Rows: road jackal, shield
  husk, vault moth. Columns: ready, recovery/motion, windup, defeated.
  Prompt: isolated low sandy-gray hound, ragged drowned armored figure,
  and powder-gray cave moth, rendered in four matching dungeon enemy poses,
  hand-dithered muted pixel-art colors, transparent background.
Both runtime atlases are sliced/repacked with scripts/compile-cast.sh.

innkeeper.webp is an original built-in generation. Prompt: isolated
full-length front-facing older freckled medieval innkeeper, cream coif,
russet waistcoat and slate-blue apron, drying her hands at waist level;
realistically proportioned dithered 1990s fantasy RPG pixel sprite, no
scenery or floor shadow, transparent. Scaled to in-game pitch in WebP.

town-walk.webp is original built-in image generation using town-cast.webp as
the character and palette reference. The 4 x 4 grid has 76 x 104 transparent
cells, ordered in rows: blue spear guard, red shield guard, gardener, traveler.
Each row uses contact, passing, opposite contact, opposite passing from
a three-quarter view, with no floor shadow or background. Atlas registration
keeps a constant scale and boot baseline; see scripts/register-town-walk.py.
The two guards and the traveler also provide the arrival instructors' walk
sprites. The original cast still supplies idle poses and dialogue portraits.
