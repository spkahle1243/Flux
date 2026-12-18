# How the hero moves

The hero is a scavenger who lives by running, climbing and getting out of sight. Movement has to feel quick and sure under the thumb, and the body has to show its weight.

## The controller (`src/core/mover.js`)

- **Velocity, not position.** You speed up over about 0.15 s and stop over a little less, so starts and stops read as effort without lagging the stick.
- **Turns keep momentum.** A small change of direction bends the run almost at once; a big one steers round over a few frames; a full reversal at speed skids, braking hard with the body thrown back, then pushes off the other way.
- **Speeds.** Walk 2.0, jog 4.6 (keys and a full stick), sprint 6.8 (Shift, or a fully pushed touch stick), crouch 2.1 m/s. Uphill is slower, downhill a touch quicker.
- **A forgiving jump.** Coyote time (0.12 s after leaving an edge), jump buffering (a press up to 0.16 s early still counts), variable height (let go early for a hop), lighter gravity at the top of the arc and heavier coming down. About 1 m at full height.
- **Climbing.** Jump at anything you can get your hands on (0.55–1.95 m up) and you vault or mantle onto it; in the air you grab ledges on the way past. Low walls, crates, carts, counters and steps all count.
- **Slide.** Crouch while sprinting: a burst of speed that slows on the flat, runs on downhill, and can be jumped out of.
- **Dodge roll.** X or Left Alt: a quick roll in the direction you're pushing, steerable a little; a hard landing at speed turns into a roll automatically.
- **Hard landings.** Big drops squash the body and slow you briefly, unless you roll out of them.
- **Steps don't jolt.** What you stand on snaps to stairs; what you see glides over them.

## The body (`engine/gait.js`)

No stored animation: every frame is posed from how the body is moving, after David Rosen's procedural approach in Overgrowth.

- **Stride wheel.** Distance travelled turns the step cycle, and stride length grows with speed, so feet don't skate at any pace.
- **Walk and run blend by speed.** Walk is a heel-to-toe swing with the bob highest as the legs pass; the run has a high heel kick, bent elbows and a forward lean with the bob lowest at mid-stance.
- **Lean from the feet.** The whole body tips into acceleration and banks into turns (from the centripetal force, softened), through springs that overshoot slightly and settle.
- **Air, landing, skid, slide, roll and mantle** each have their own shape: tuck on the way up, reach for the ground coming down, squash on landing, arms out to balance.
- **Head.** Stays level against the lean and turns toward where the camera looks.
- **Standing still.** Breathing, and a slow shift of weight from one leg to the other.

## The camera

A boom over the right shoulder. It follows quickly side to side and softly up and down, so jumps and stairs don't jolt it. It pulls in at once when something is in the way and eases back out. It widens slightly at sprint speed and in a slide, tilts a hair into hard turns, and shortens indoors.

## Climbing (December)

Assassin's Creed is the model: climbing and running are one system, quick to go up and just as easy to come down. Every move is still a believable reach, not a float.

- **Any house wall with a grip is climbable**: stone, timber, windows and sills. Walls glazed with ice in the Ice Quarter are not, and a ruin has nothing to climb to. You can see which is which.
- **Getting on.** Jump at a wall, sprint into it, or hit it in mid-air while pushing toward it. From the ground you run a couple of metres up it first.
- **On the wall.** W climbs, hand over hand, at 2.3 m/s, or 3.1 m/s with Shift. A and D shimmy along, round corners and onto the next face. S climbs down. Space leaps about 1.5 m up, or sideways if you're pushing along the wall. Pull away and press Space to kick off backwards. C lets go.
- **Over the top.** Reach the eaves and you pull yourself onto the roof. Roofs are walkable all the way to the ridge.
- **Parkour down.** On a roof, C (or roll) at the edge hangs you off the eaves, ready to climb down.
- **Rooftop highways.** About 30 tall buildings have ladders (the fastest way up, 3.4 m/s). Planks bridge a few lanes where the roofs nearly meet. Carts, crates and low walls still give you a boost, as in Assassin's Creed II.
- **Tuning the lean.** The body's lean now runs through critically damped springs with small targets, and the bank follows how fast the run is actually turning. When the body swings round to face a new direction, that no longer counts as a turn.
