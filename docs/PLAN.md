# The plan

## The game
People are gone; it has been some forty years. You are a male tiger, a wanderer. You wake somewhere on the real map, you do
not know where, and you walk. There is nothing to win. You travel, rest, hunt when you must, and watch the light change.

**Alone.** Wind, rain, birds, your own breath, and long stretches with nobody. Other animals are few. Another tiger is rare.

**Hunger.** You wander freely until he is truly hungry. Then instinct takes over: his head drops, the world goes quiet, scents
sharpen, and he stalks, hunts and eats by himself. If it fails he rests and tries again.

| State | What you see |
|---|---|
| Hungry | Slower, smells food from further away, takes small prey or an old carcass |
| Tired | Shorter sprints, heavy steps, at last only a walk |
| Hurt | Limps, cannot sprint; rest, water and food heal him over days that pass as he sleeps |
| All of it, too long | He lies down, the screen fades, he wakes days later, thin and weak |

**Another tiger.** First its scent marks, then a warning. Leave, or stand and fight. Either may back off; you may be hurt.

**Sky.** Sun and moon rise and set as they really do there, with the moon's real phase. A new moon's night is nearly black.

**Camera.** Low behind him, slow, like a film.

## Where the world comes from
| What | Source | How real |
|---|---|---|
| Roads, water, buildings and their heights | OpenStreetMap, by OpenFreeMap | Real; missing heights are guessed, walls and vines are drawn |
| Hills | Terrain Tiles (Mapzen, AWS Open Data) | Real, but smooth |
| Kind of land | NASA MODIS land cover, yearly | Real, about 500 m a dot |
| How green | NASA MODIS NDVI, every 16 days | Real, else the usual season |
| Plants and animals of a region | GBIF, iNaturalist | The right kinds; where they stand is simulated |
| Sun, moon | `src/world/sky.js` | Calculated, moon to about a third of a degree |

## What is here now
Brought over from [Hejje](https://github.com/usr-canis/hejje) and working together in one scene (`index.html`): the tiger with
his gaits and rest, smooth movement, the map's colours by day and night, land from satellites, seasons, sun; new: the moon,
and waking at a random town that has enough ruins, water and green around it.

**It is a check that the parts fit, not how the game will look.** Bare ground, plain boxes, and a tiger made to be seen small.

## Build order
Each step is finished and judged before the next.

1. **The ground he walks on.** Our own 3D scene (three.js, WebGL) made from the same map data. The map library used now draws
   flat maps: it has no shadows, grass or water worth the name, and he is only laid over its picture, so nothing can stand in front of him.
   Ends with: he walks at dusk through grass, between real buildings, with shadows, haze and a moon, smoothly on a phone.
2. **Him, up close.** Face, fur, shoulders; drinking, lying down, stalking, sprinting, biting. The hardest part.
3. **One day and one hunt.** Wind and scent, deer that see, hear and smell, instinct, eating, sleep. Tried in snow, jungle, dry land and coast.
4. **What forty years did.** Trees in streets, vines, cracked roads, rusted cars, fallen walls; rain, mist, snow; sound.
5. **Others.** Rival tigers, wounds and healing, boar, wild dogs, bears and leopards where they belong.
6. **Any place.** The real historical range, plants and animals by region, walking on for as long as he likes.

## Known limits
- The range in `src/world/spawn.js` is rough boxes. The published historical range is to replace it.
- Some places are hardly mapped, and are skipped. Many buildings have no height.
- A new place needs a connection, and a little more as he walks.
- Map data is met with on open servers. If the game is ever widely played, its own copy of the tiles is needed.
- Nothing here has been tried on a real phone yet.
