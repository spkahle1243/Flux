# The look of Flux: carved and hand-painted

**One sentence.** A heavy, beautiful desert town that everybody left, cut by hand and painted by hand, under a hot sky. A river and its palms run through it, and the sand keeps coming.

**December: from winter to desert.** The valley used to be frozen. It is now a desert oasis, after a reference painting: sandstone and clay plaster, carved and painted relief panels, round arches, flat roofs with canvas pavilions, acacias and palms, and a green strip along the water. The rules below still hold, translated:

- ice became open water;
- snow became sand, which settles on ledges and in corners the same way;
- the glacier became a great dune spilling down the side valley;
- blue shadows became violet-blue;
- the cold became the sandstorm.

Several surfaces keep their old names in code, because every part refers to them by layer:

| Name in code | What it is now |
|---|---|
| `snow` | sand |
| `ice` | water |
| `slate` | mud brick |
| `pine` | leaves |

The relief of the land is two thirds of what it was (`RELIEF` in `town.js`).

Layout and encounter rules are in `LEVELS.md`.

## Rules
1. **Three depths.** Every view has a dark frame near you, pale air in the middle and one lit thing to walk towards.
2. **Warm earth, with three accents.** Sandstone, clay, dust and bleached wood. Three things are allowed to be strong, in small amounts: the painted relief (ochre, red, blue-black), the dyed awnings, and the green of the oasis.
3. **Shapes first.** Slightly too heavy, slightly out of true. Stone bases lean in, timber floors step out, roofs kick at the eaves. If it does not read as an outline, it is not finished.
4. **Paint, not photographs.** Every surface is laid down in brush strokes, broad first. Light is painted into edges and hollows.
5. **Quiet walls, busy edges.** Detail gathers at doors, windows, eaves and hands. Large faces stay calm.
6. **Shadows go violet-blue, never grey.** Windows are carved screens over dark rooms. Sand lies on the ledges and fills the corners, and paving shows where people still walk.
7. **People are read at 50 m.** The player is lean and dark: hood, goggles, a faded red wrap, a long coat cut ragged, a bow and quiver on the back.

## Targets, measured from the five reference paintings
| | References | Version 0.1 | New look |
|---|---|---|---|
| Colour strength | .09 to .17 | up to .30 | .10 to .14 |
| Share of the picture in deep shadow | 9 to 28% | 1 to 45% | 11 to 28% |
| Share near white | 1 to 9% | up to 45% | 2 to 10% |
| Fine detail | 12 to 34% | 2 to 4% | 7 to 17% |

## How it is made
| Step | File |
|---|---|
| Painted surfaces, 15 of them | `materials.py`, `painter.c` |
| Carved parts: buildings, props, ice, people | `kit/parts.py`, `kit/far.py`, `kit/people.py` |
| Baked lamplight and skylight | `kit/lightbake.py` |
| Engine | `../engine` |
| Dressing the map | `../src/scenes/district.js` |

`tools/bake.sh` rebuilds parts and light. `tools/bake.sh plaster snow` repaints those surfaces first. `npm run look` builds the walkable preview.

## Building in the desert (December)
Each 4 m bay comes in three wall materials: clay plaster (no suffix), sandstone (`_a`) and mud brick (`_m`).

- **Ground floor:**
  - `g_sdoor` / `g_sdoorshut`: a round-arched doorway, deep, framed in a band of relief
  - `g_swin` / `g_swinr`: a small deep window with a carved wooden screen; `g_swinr` adds relief panels either side
  - `g_spanel`: a tall carved panel
  - `g_swall`: plain wall with an air slit
  - `g_sarch`: an open arcade bay
  - `g_sshop` / `g_sshopshut`: a stall front with a dyed awning
- **Upper floors:** `u_swin`, `u_swinb` (with a painted band), `u_stwin`, `u_spanel`, `u_sbox` (a screened wooden box hung over the street).
- **Parapets:** `r_spar` (plain), `r_sparstep` (stepped merlons), `r_sparspike` (Sahel pinnacles), `r_sparband` (carved band).
- **On the roofs:** `canopy` (square pavilion) and `canopy2` (round umbrella pavilion). They stand on about four roofs in ten.
- **In the streets:** `stall`, `jar`, `shade`.
- **Far off:**
  - `fhouse0`–`4`: whole buildings, flat-roofed, for distance
  - `rtower0`–`1` and `stower0`: round and slab towers
  - `temple`: the Sun Court, on the hill where Saint Ember's stood: a podium, a great stair, a hall of carved panels and two slab towers
- **Living things:** `acacia0`–`2`, `palm0`–`1`, and `bush0`–`1` (scrub along the river).

Styles are listed in `src/scenes/arch.js`. Upper bays are picked one by one by `h.ub(side, bay, floor)`, and the floor plan uses the same pick, so every opening outside has a hole behind it inside.

## Building in the desert, second pass (December)
A geometric review against the reference painting:

- **One wall, not a grid of bays.** The pilaster at the end of every 4 m bay is gone. Walls run on, corners get a full-height battered pier with quoins, and a string course runs round each floor.
- **More wall than window.** Upper floors are mostly plain (`u_splain`). Windows, carved panels and screened boxes are the events on a quiet face.
- **Great doors.** Halls, merchants' houses and inns get `g_sportal` on the front: a round-arched recess two storeys high, with the door at its foot, a carved panel and a screened window above, framed in relief bands.
- **Terraces.** A house you can't enter may step its top floor back from the street, leaving a terrace with a pavilion on it. Its roof and collision step with it.
- **Round houses.** Drums of plaster with a pavilion on top (`rtower0`/`1`) stand along the streets, about 20 in a town.
- **Sitting on the ground.** Sand against a wall is now a strip of mesh laid on the terrain itself, deepest at the wall, feathered out to nothing, and kept clear of doorways. The ground is dug down to the floor under every building, so a hillside never comes through a wall. Ruins fill with sand from the floor up, rubble sits on the terrain, and scrub on a slope is sunk so no edge floats.
- **The hero dresses for the heat.** The dark long coat and hood are gone. The hero now wears:
  - a cream knee-length robe
  - an indigo shawl
  - an indigo head wrap with a veil over nose and mouth, so only the eyes show
  - sand goggles pushed up on the wrap
  - a red sash knotted at the hip

  Everyone else wears desert colours too, set in the dye rows in `engine/surfaces.js`.
