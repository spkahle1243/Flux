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
