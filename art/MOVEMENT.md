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

## Climbing (December, second pass: handholds)

Assassin's Creed is the model, and what makes it work is that **you climb on things**. A climb is a route you read on the building.

**Holds.** These are things you can see and hold:
- window sills and lintels
- the string course at the foot of every floor, and the band at the top of the ground floor
- the frames of carved panels and the tops of door frames
- the screened wooden boxes
- the cornice under the parapet, and the parapet's top
- ladder rungs
- quoin stones up every corner

Plain wall has none. Holds come from the same bay-by-bay choice the scene draws (`src/core/holds.js`), so a hold is never invisible and a ledge is never fake. Windows make the routes up a face. Corners always go all the way. Plain bays have to be crossed along a band.

**Getting on.** Getting on a wall always takes Space:
- Jump at a wall and your hands reach for the nearest hold within 2.25 m (or 2.95 m with a jump up to it).
- In the air, a hand that passes a hold takes it.
- On a roof, C at the edge drops you onto the cornice.

Running or sprinting into a wall or a doorway never starts a climb. That was why doors were hard to get through.

**On the wall.**

| Control | What it does |
|---|---|
| W | Reaches up to the next hold, up to 1.75 m above and 0.65 m to either side, leaning toward the side you're pushing |
| Space + W | Leaps up to 2.7 m, the long reach |
| A, D | Slide your hands along a hold; at its end, reach across a gap of up to 0.85 m to the next |
| Space + A or D | Leaps a gap of up to 2.2 m; a band that runs to the corner takes you round it |
| S | Reaches down, or steps off near the ground |
| C | Lets go |
| Pull away + Space | Kicks off backwards |

If nothing is in reach, the hand goes up, finds only wall, and comes back.

**Over the top.** W from the top of the parapet pulls you over onto the roof, or onto a terrace where a top floor steps back.

**The body** (`engine/climbpose.js`) places each hand on its hold and each foot on a hold below. If there is none it braces the feet on the wall, and if there's nothing at all within reach, the legs hang and swing. Every move has three beats: the leading hand lifts off and arcs to the new hold, the body follows with the hips rising into it, and the other hand catches up. Arms and legs are two-bone reaches; the trunk comes from the gait.

**Tests:**
- `node tools/climbtest.mjs <seed>` sends a climber up 40 houses with nothing but the controls. In seeds 5, 7 and 23, between 37 and 38 of 40 reach the roof, in 6–7 s on average.
- `node tools/doortest.mjs <seed>` walks and sprints at every door, from straight on and at an angle. All of them end up inside; none start a climb.

- **Tuning the lean.** The body's lean now runs through critically damped springs with small targets, and the bank follows how fast the run is actually turning. When the body swings round to face a new direction, that no longer counts as a turn.
