# Bow combat

What we copied, and from whom:

- **Aim and draw are separate buttons** (Horizon, Tomb Raider). Hold right mouse to raise the bow: the camera pulls in over the right shoulder and you walk at a stalk (2.4 m/s, no sprint), turned side-on to the target. Hold left mouse to draw. Let go to loose.
- **Tension, then a moment to loose.** A full draw takes 0.8 s. For the next 0.32 s the reticle closes to a ring and the shot does 20 % more damage with less spread. Hold any longer and the aim starts to sway; fatigue builds and the sway grows.
- **Two probes** (The Last of Us Part II). An invisible arrow flies from the camera along the reticle, with gravity, and decides what gets hit. The arrow you see leaves the bow and closes onto that line within a fifth of a second. You hit what the reticle is on, even though the bow is off to one side.
- **Sound carries the feel.** Creak while drawing, a click at full draw, the release, a whiz when one passes your ear, and a thud that depends on what it hits: wood, snow or flesh. All of it is made in code (WebAudio), so there are no files to load.
- **Arrows stay where they land.** They stick in walls, butts and bodies. Walk over the ones in the world to take them back. Plain arrows survive 70 % of the time.

## Arrows

| Arrow  | Use | Notes |
|--------|-----|-------|
| Plain  | everyday | 24 to start |
| Bodkin | armour | 15 % more damage and a little faster; ignores a brute's armour |
| Bell   | distraction | little damage; rings where it lands and draws raiders to look (heard 32 m) |

Change arrows with Q, or 1–3.

Damage at full draw is 74. A tight shot does ×1.2. Hits to the head do ×2.6, to the legs ×0.7.

Arrow speed runs from 26 m/s at a light draw to 60 m/s at full draw. Gravity is 6 m/s², so aim a hand high at 30 m.

## Raiders

They work in crews: the lane on the way into town, the Market, Well Square and the South Gate.

- **Archers** have 100 hp. They keep 11–30 m away, strafe and lead their shots.
- **Brutes** have 160 hp and half armour. They close in and wind up a club swing, which you can see coming. Roll through it: the first 0.35 s of a roll dodges it.

Awareness rises in stages: **unaware → suspicious → combat → search**.

- **Sight** is a cone (about 120°) out to 42 m with a line-of-sight check. It shrinks when you crouch (×0.55) or are indoors (×0.55), and grows when you climb (×1.2).
- **Hearing**: sprinting carries 15 m, jogging 6 m, walking 2.5 m, crouching nothing. Landing from a jump carries 7 m, or 14 m from a hard landing. An arrow that misses makes a noise where it lands.
- A raider who spots you shouts, and every crewmate within 30 m joins in.
- When they lose you, they search where you were last seen, then give up.

A crew comes back two minutes after it is wiped out, once you are more than 110 m away.

## You

You have 100 hp. Health comes back at 6 per second after 6 s without being hit. If you fall, you wake back at camp: the crews calm down and your quiver is topped up to at least 12 plain.

## Touch

The round **Draw** button raises the bow and draws. Drag it to aim, and let go to loose. While you drag, a light aim assist pulls toward the nearest raider inside 0.1 rad.

## Files

- `src/combat/arrows.js`: flight, the two probes, sticking, picking up, noise
- `src/combat/bow.js`: the draw (tension, sway, quiver) and the rig (two-bone IK arms, bow, string, nocked arrow)
- `src/combat/raiders.js`: crews, senses, states, shooting and swinging
- `src/combat/fight.js`: wires it all into the walk: controls, practice butts, being hurt, respawn
- `src/combat/hud.js`: reticle, hit markers, quiver, health, damage direction
- `src/combat/sound.js`: every sound, made in code

`node tools/fighttest.mjs` checks that shots land on the practice butts, that a still raider takes hits to the head, chest and legs, and that a crew notices you and shoots back.

## The sandstorm

The storm decides how long you can stay out. It runs in a cycle:

| Phase | Length |
|---|---|
| Clear | 5 min (3.5 min the first time) |
| Rising | 75 s |
| Storm | 2 min |
| Passing | 50 s |

The top of the screen shows the clock: "Storm in 3:12", then "Storm coming", then "Sandstorm: get under a roof".

**What the storm does:**

- **Air:** fog thickens to about 30–40 m of sight. The air turns brown, the sun dims and reddens, and dust streams past.
- **Wind:** it rises in pitch and loudness, and is muffled indoors. It leans on you out in the open (up to 0.7 m/s) and slows your walk by up to a third.
- **Raiders:** they see 72 % less far and hear 55 % less far, so a storm is cover as well as danger.

**Exposure.** Out in the open, exposure fills (about 40 s in a full storm). Under a roof, or within 14 m of the camp fire, it empties in about 14 s. While the bar is full you lose 9 hp a second, cough, and the edges of the view go brown. If the storm kills you, the crew brings you back to camp.

**K** calls the storm now, for trying it out. The code is in `src/combat/storm.js`, the wind in `sound.js` (`wind`, `cough`) and the clock in `hud.js` (`storm`). `node tools/stormtest.mjs` runs it through.

## Hands, and what falls out of them

- **Clubs** are held by the thin end, the thick capped end coming out past the thumb, forward and up (`GRIP` in `raiders.js`). They go back over the shoulder on the wind-up and straight out on the hit.
- **When a raider dies**, the club, or the bow if it was raised, drops, falls and lies flat on whatever slope is there. A slung bow stays on the back. The body falls the way the arrow was going and lies along the ground. All of it is cleared when the crew comes back.
- `node tools/weapontest.mjs` checks which way the clubs point and that nothing is left in the air.
