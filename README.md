# Flux

Every day at noon the ice opens, and a dead empire is lying underneath it. Climb down, take what you can carry, and be quiet about it.

![The valley above the ice](docs/valley.jpg)
![The buried city, across the gorge](docs/gorge.jpg)
![The temple over the Undercity](docs/temple.jpg)

Flux is an extraction game with ranged weapons you build yourself, a base you grow, ice that reacts to noise, and rival salvagers who remember what you did to them. It runs in a browser, on a computer or a phone, with nothing to install.

## Play

Open `docs/index.html` in a browser. It is one self-contained file.

To give it a web address: **Settings → Pages → Deploy from a branch → `main`, folder `/docs`**.

| | Keyboard and mouse |
|---|---|
| Move, look | `W A S D`, mouse |
| Aim, shoot | Right mouse, left mouse |
| Sprint, crouch, jump | `Shift`, `C`, `Space` |
| Use, search, talk | `E` |
| Switch weapon | `1` `2` `3` |
| First or third person | `V` |
| Bag, map, pause | `Tab`, `M`, `P` |

On a phone, the left side moves, the right side looks, and buttons appear on screen. "How to play" in the game has the full list.

## What is in 0.1

- One district of the buried city on four levels, from the snow crust down to the Hearth, which only opens on a long flux
- Ice with stress. Loud weapons bring it down; quiet ones do not
- Ten weapon frames and three hybrids, with swappable actions, grips, sights and fittings, plus different kinds of ammunition
- Two crews of four with memory, witnesses, gossip, promotions, grudges and favours
- A home on the peaks with rooms to build, a trader, a thaw table and a workbench
- Days, saves, death that costs you your best weapon, and nights shut in under the ice

## Not in yet

Co-op, the other two crews and their full numbers, outposts, raids on your base, more districts and regions, and an ending.

## Work on it

```
npm install
npm run dev      # local server
npm test         # rules for crews and memory
npm run build    # writes dist/index.html and docs/index.html
```

| Folder | What is there |
|---|---|
| `src/data` | The city map, places, weapons, items. Start here to change content |
| `src/sim` | Crews: memory, witnesses, gossip, promotion |
| `src/world` | The grid and how the city is laid out |
| `src/render` | Shaders, models, the far vistas, the painterly finish |
| `src/game` | Runs, ice, player, rivals, story, home |
| `src/ui` | Panels and HUD |
| `tools` | Headless checks: rules, long bot runs, ice falls, real keys, frame cost |

Built with [three.js](https://threejs.org) (MIT). Every model and sound is generated in code.
