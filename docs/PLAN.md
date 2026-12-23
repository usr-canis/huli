# What it does

You are a tiger on the real roads of the world. Hold **Go** and he walks, trots, then runs, up to 60 km/h; **Brake** slows and stops
him; **Left** and **Right** choose the next road to that side. Pressing the same side again takes the next one round, if there is one. **U-turn** takes him back
along the same road: he slows for it, or turns on the spot when he stands.

**Wander** lets him find his own way at his own pace while you watch: always on to somewhere new. He goes over known ground only to get out
of a place with no other way, such as a small island or a closed valley. Any control, or **Take over**, gives him back.

A tap on the road's name shows where he is: on a map from above with the way he has come, and what is known of the road.

## Parts
| File | What it does |
|---|---|
| `src/world/tiles.js` | Downloads and reads the map's tiles |
| `src/world/roads.js` | The roads as a network: which meet, and which only pass over or under |
| `src/world/runner.js` | Keeps him on it: speed, braking, slowing for corners, turns, dead ends |
| `src/world/wander.js` | Finds a way that never crosses itself, by looking about a kilometre ahead |
| `src/world/where.js` | The road and the place in words |
| `src/world/trees.js` | Trees where the map has woods and parks, and along streets; in a worker |
| `src/world/map.js`, `lights.js` | How the map, the sun and the moon look |
| `src/world/sky.js`, `clock.js` | Where the sun and moon are, and the time there |
| `src/world/places.js` | A random town, and the search |
| `src/main.js` | Joins them with the buttons and the tiger |

## Where the world comes from
| What | Source | How real |
|---|---|---|
| Roads, water, houses and their heights | OpenStreetMap, by OpenFreeMap | Real; missing heights are guessed |
| Kind of road, surface, one way, number | The same | Real, where mapped |
| Speed limit, lanes, lights, part of town | OpenStreetMap's search | Real, where mapped; asked every 400 m, or 60 m while the sheet is open |
| Trees | Drawn | Woods and parks are real, each tree and those along streets are made up |
| Walls, windows, colours of houses | Drawn | Made up |
| Hills | Terrain Tiles (Mapzen, AWS Open Data) | Real, but smooth |
| How green the land is | NASA MODIS, every 16 days | Real where he starts, else the usual season |
| Sun, moon | Calculated | Moon to about a third of a degree; both drawn larger than life |

## Known limits
- The map has no bridges or tunnels in 3D: he runs on the ground there.
- One-way roads do not matter to him. Footpaths are left out, so in Venice he starts where the cars are.
- The tiger is drawn over the map, larger than life, so a house never hides him. Houses let the road show through, and dots show his way for the next 60 m.
- MapLibre 5 fails when it has only its coarsest hill tile near a close view: the hills' `minzoom` of 5 keeps it from that.
- When a phone draws fewer than 33 pictures a second, the map gets lighter by itself, in two steps (`lighten` in `src/main.js`).
- He is a picture of the tiger from Hejje, made to be seen from behind and above.
- The map, hill and search servers are free and shared. If many people use this, it needs its own copy of the map.

## Left out
The first plan was a game of survival. It was given up for this; it is in the history of this file.
