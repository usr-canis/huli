# What it does

You are a tiger on the real roads of the world. Hold **Go** and he walks, trots, then runs, up to 60 km/h; **Brake** slows and stops
him; **Left** and **Right** choose the next road to that side. Pressing the same side again takes the next one round, if there is one. **U-turn** takes him back
along the same road: he slows for it, or turns on the spot when he stands.

## Parts
| File | What it does |
|---|---|
| `src/world/tiles.js` | Downloads and reads the map's tiles |
| `src/world/roads.js` | The roads as a network: which meet, and which only pass over or under |
| `src/world/runner.js` | Keeps him on it: speed, braking, slowing for corners, turns, dead ends |
| `src/world/map.js`, `lights.js` | How the map, the sun and the moon look |
| `src/world/sky.js`, `clock.js` | Where the sun and moon are, and the time there |
| `src/world/places.js` | A random town, and the search |
| `src/main.js` | Joins them with the buttons and the tiger |

## Where the world comes from
| What | Source | How real |
|---|---|---|
| Roads, water, houses and their heights | OpenStreetMap, by OpenFreeMap | Real; missing heights are guessed |
| Hills | Terrain Tiles (Mapzen, AWS Open Data) | Real, but smooth |
| How green the land is | NASA MODIS, every 16 days | Real where he starts, else the usual season |
| Sun, moon | Calculated | Moon to about a third of a degree; both drawn larger than life |

## Known limits
- The map has no bridges or tunnels in 3D: he runs on the ground there.
- One-way roads do not matter to him. Footpaths are left out, so in Venice he starts where the cars are.
- The tiger is drawn over the map, larger than life, so a house never hides him. Houses let the road show through.
- MapLibre 5 fails when it has only its coarsest hill tile near a close view: the hills' `minzoom` of 5 keeps it from that.
- He is a picture of the tiger from Hejje, made to be seen from behind and above.
- The map, hill and search servers are free and shared. If many people use this, it needs its own copy of the map.

## Left out
The first plan was a game of survival. It was given up for this; it is in the history of this file.
