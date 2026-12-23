# Huli (ಹುಲಿ)

*Huli* is Kannada for tiger. A game for the phone's browser: you are a tiger, alone, wandering a world without people. The world is
the real map; the season, the sun and the moon are those of the place where you wake.

**It is at its very start.** What runs now only shows that the parts fit together. See [the plan](docs/PLAN.md).

## Run it
```
npm start      # then open http://localhost:8080
npm test       # needs Node 20 or newer
```
Hold to walk, two fingers to trot, move sideways to turn; or the arrow keys, with shift to trot. For trying things out:
`?at=43.12,131.92` chooses the place, `&t=2026-02-10T08:20:00Z` the time, `&h=10` the direction.

A place is chosen on your own device. The map, hills and satellite servers are asked for the tiles around it, as with any web map.

## Credits
- Map: © [OpenMapTiles](https://openmaptiles.org) © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, served by [OpenFreeMap](https://openfreemap.org)
- Hills: Terrain Tiles by Mapzen, AWS Open Data ([sources](https://github.com/tilezen/joerd/blob/master/docs/attribution.md))
- Land cover and greenness: MODIS, by NASA's Global Imagery Browse Services (GIBS), part of ESDIS
- Drawn with [MapLibre GL JS](https://maplibre.org) ([its licence](vendor/maplibre/LICENSE.txt))
- The tiger, the movement and the map's look come from [Hejje](https://github.com/usr-canis/hejje)

## Licence
[GNU General Public License](LICENSE), version 3 or later. MapLibre and the data above keep their own terms.
