# The look of Flux: carved and hand-painted

**One sentence.** A heavy, beautiful, buried empire, cut by hand and painted by hand, lit by small lamps that somebody is still keeping.

## Rules
1. **Three depths.** Every view has a dark frame near you, pale air in the middle and one lit thing to walk towards.
2. **Muted, with two exceptions.** Earth, ash, slate and old ice. Only red cloth and lamp gold are allowed to be strong, and only in small amounts.
3. **Shapes first.** Slightly too heavy, slightly out of true. Stone bases lean in, timber floors step out, roofs kick at the eaves. If it does not read as an outline, it is not finished.
4. **Paint, not photographs.** Every surface is laid down in brush strokes, broad first. Light is painted into edges and hollows.
5. **Quiet walls, busy edges.** Detail gathers at doors, windows, eaves and hands. Large faces stay calm.
6. **Shadows go blue, never grey. Lamps go gold, never orange.**
7. **People are read at 50 m.** The player is goggles, a red scarf, a bedroll and one small lamp.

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
