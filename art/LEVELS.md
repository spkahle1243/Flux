# Laying out Flux: the town in the valley

## What we took from the games that do this well
- **Always something near.** ARC Raiders keeps a point of interest close by wherever you are, and keeps dropping new things into the map during a round.
- **Fights happen where valuable routes cross.** In Buried City, the flashpoints are the squares, hospitals and malls where several good routes meet. Narrow lanes give close fights; squares and courtyards give crossfire and third parties.
- **Dense surroundings, short sightlines.** Buried City is cluttered on purpose, so players rely on sound, position and timing rather than long views.
- **Readable compounds, tall landmarks.** Hunt: Showdown's favourite compounds are clear and uncluttered, and tall structures tell you where you are.
- **Medieval towns weren't random.** Streets followed the ground, squares widened where roads met, plots were narrow at the front and deep behind, and each quarter built its own kind of house.

## The rules Flux uses
1. **The ground decides the streets.** Every street is a curve laid over the land, and the land is smoothed under it. No street is straight for more than about 60 m.
2. **The streets decide the houses.** Houses face the street they stand on, turn with it and step down the slope. Blocks fill in behind with yards, back houses and gaps you can slip through.
3. **Every quarter looks and plays differently.**
   | Quarter | Houses | Play |
   |---|---|---|
   | The hill | Tall timber and stone, two or three floors above | Climbing streets, long views down, crossfire across the ring lane |
   | The quay | Wide stone warehouses with front gables | Long open frontage on the river: exposed, with big rooms to loot |
   | The west bank | Low cottages, a third of them ruined | Broken cover, quick routes, the camp |
   | The Ice Quarter | Ruins half swallowed by the glacier | Sheltered approach, ice columns to hide behind, nothing to see past 20 m |
4. **One landmark everybody can see.** Saint Ember's stands on the hill inside its wall. It's the best vantage point and the best loot, so everyone ends up heading for it.
5. **Squares are where you're seen.** The market, the camp and Well Square sit where routes meet. Crossing one is a decision.
6. **Every route has an alternative.** The bridge is broken in the middle. You either drop to the river ice, which is fast and exposed, or go round by the quay. The Back Lane flanks the hill, and alleys connect parallel streets.
7. **The cold tells the story.** Snow lies deepest in the quarters nobody went back to. Paths are trodden only where people still come. The only warm light in the valley is a rival crew's fire.

## Encounters to build next
- **Smoke you can see.** The camp fire is visible from the bridge and the West Road. Rivals have their own routines, and noise brings them out.
- **Sound carries along streets and stops at walls.** A shot echoes down a street but is muffled behind a block, so you can hear where a fight is without seeing it.
- **The ice moves.** Loud fights near the glacier bring down columns, which can close a lane or open a new one.
- **Late-day squeeze.** As the light goes, fewer ways out stay open and they draw everyone together, as ARC Raiders does with its extraction points.
- **Rooftops.** Ruined upper floors and broken roofs are the next layer: a quiet route over a loud street.

## Where it is in code
- `src/scenes/town.js`: terrain, river, glacier, street plan, quarters, house placement, collision
- `src/scenes/townscene.js`: building each house from its parts, landmarks, forest, camp, mood
- `tools/plan.py`: draws the plan from above

## Interiors (December pass)

What the research said, and what we took from it:

- **Scale is set by the body, not by the facade.** Corridors and side rooms stay tight and plain; halls get the height. Ceilings are 4.2 m on the ground floor, 3.2 m above, and the halls and chapels open to two storeys. Nothing indoors is taller than it needs to be for the space it is.
- **A hierarchy of spaces.** Every building has a main room you see from the door, rooms behind it that are smaller and more particular, and a way up. The stair is always visible from somewhere you'd stand and wonder.
- **Every building tells what happened here.** Each interior is furnished for what the building was (smithy, weaver, shop, inn, guild, warehouse, chapel, tower house), then gets one small story: someone squatted by a fire, someone barricaded the door, someone turned the place over, or the roof gave and the snow came in.
- **Loops, not dead ends.** Enterable buildings have a second door to the back or side wherever the ground allows, so a house is a route through the block as well as a place to search.
- **Inside is the close-range layer.** The open streets and squares are for long sightlines; interiors are for short, sharp, vertical fights: galleries over halls, a loft over half a warehouse, five floors of tower stair.

### Building kinds

| Kind | Size (bays × bays, 4 m each) | Floors you can reach | Where |
|---|---|---|---|
| Cottage | 1–2 × 1–2 | 1 | West bank, Ice Quarter, hill edges |
| Town house | 2–3 × 2 | 2: trade room in front, kitchen and store behind, bedrooms over | everywhere |
| Hall (inn / guild) | 3–5 × 3 | ground hall with posts, kitchen off it, gallery round a double-height void | hill main streets, around the Market |
| Market hall | 3 × 2 | open arcades below, a loft above | the Market |
| Warehouse | 3–6 × 3 | aisles of crates and sacks, a loft over the back half | the Quay |
| Tower house | 2 × 2 | 4–6, a stair turning round the walls with a landing each floor | the hill |
| Chapel | 2 × 3–4 | one tall nave: pews, altar, the saints, a belfry | hill and west bank |

About a third of the town's street houses can be entered, plus every hall, market hall, warehouse, tower house and chapel. Ruins can't be.

### How it is built

- `src/scenes/interior.js` turns a building into a plan: floors, rooms, partitions with doorways, stairs, open voids with rails, and furniture placed against walls and clear of doors, windows and stairs.
- `src/scenes/town.js` turns the plan into walls with gaps, furniture boxes, and floor heights (`ground()` reads the floors and stairs). Doors open only where the ground outside is within reach, and stone steps are added where the street is lower.
- Inside surfaces are flagged (tint.w above 1.5) so no snow lies indoors and the frost is lighter. Interiors draw only within about 46 m.

## The building catalogue (December, second pass)

Every building is now a **type** (what it is for) built in a **style** (how its facade is made). Both are data in `src/scenes/arch.js`.

- **30 types** (there were 7):
  - homes: cottage, longhouse, fisher's hut, almshouse, town house, row house, merchant's house
  - trades: shop, bakery, smithy, cooper, apothecary, chandler, butcher, weaver, tannery, brewery, granary, stable, warehouse, ice house
  - halls: inn, tavern, guild hall, bathhouse, library, barracks, market hall
  - others: chapel, tower house, watchtower
  Each type has a footprint and height range, the quarters it belongs in, how likely you can go in, a floor-plan family and a trade that decides its furniture.
- **12 styles** (there were 3): jettied timber, limewashed timber, plastered, ochre plaster, dressed stone, crow-stepped stone, battlemented stone, weatherboarded, slate-hung, galleried, shop-fronted timber, and boarded-and-slated. Each sets the ground-floor modules, the upper-floor modules, the limewash colours, the inside lining and the roof form.
- **New kit modules:** plank walls (with a door, a shut door, or a window), weatherboarded and slate-hung upper floors, an upper gallery under a lean-to roof, a shop front (open, with its stall board down, or shuttered), a battlemented parapet, a barrel and a baker's oven.
- **Roof forms:** eaves to the street, a gable to the street, crow-stepped gables, or flat behind battlements. A watchtower's flat roof is reached by an inside stair through a hatch.

### Architectural rules the generator now keeps

1. **Every building is closed.** Each building you can't enter still gets an inner skin: walls facing inward, a floor at every storey, and a ceiling under the roof. A broken roof shows the underside of what's left of it, and its gable ends from inside. You can't see through a building from any side.
2. **Stairs are planned before rooms.**
   - Every flight runs along a wall.
   - It has a clear landing at least 1.15 m long before the first step, and an arrival area at the top.
   - Where a straight flight won't fit, it turns a quarter on a corner landing.
   - The first flight of a turning stair is kept short enough to leave headroom under the floor above.
   - The hole in the floor above ends at the top step.
3. **Keep-outs.** Partitions, doorways, posts, galleries and furniture keep out of stair landings, arrivals, exterior doorways and their approaches. A partition that would cut a stair isn't built.
4. **Walkways.** Every room keeps a metre-wide walkway clear from each way in and out to its middle, so no table or cart can cut a room in two.
5. **Doors stay usable.** Later buildings aren't built on an existing doorstep. Street clutter keeps clear of doors. A door that would open into a drop, into the hillside or into something solid becomes a window. Almshouse cells whose street door had to close get an inner doorway to the next cell.
6. **Verification.** `npm run arch` walks every enterable building in three towns on a 0.3 m grid from its doors, using the player's own collision. It reports any floor or room that can't be reached and any furniture placed on a stair. All three towns currently pass with no problems.

## Doorways

A doorway has to be clear to the **eye**, not only to the collision boxes. `node tools/doorsight.mjs` casts rays through every street door and inner door against the triangles really drawn, and lists what is in the way. `tools/doortest.mjs` only walks through the collision, and passed for a while with a stone plinth drawn across every door.

- The plinth stops either side of a door (`footing(k, m, gap)` in `sand.py`), and the threshold is flush with the floor.
- Inner door frames are two posts and a lintel.
- On the room side the arch is finished by `surround()` in `interior.js`; `DOORS` holds each doorway's shape, which locked doors are cut to as well.
- The ground is levelled in front of every door, and sand, rubble and rock pillars keep away (`doorClear` in `town.js`).
