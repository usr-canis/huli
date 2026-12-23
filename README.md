# Huli (ಹುಲಿ)

*Huli* is Kannada for tiger. Run as a tiger on the real roads of the world, in 3D, under the sun and moon of that place.

Open it on a phone: **https://usr-canis.github.io/huli/**

Hold **Go** to run and **Brake** to stop; **Left** and **Right** choose the next turn, and the button between them turns him round; two fingers zoom. Time and season are those
of the place now; the button with the sliders changes them, the magnifier goes somewhere else. On a keyboard: the arrow keys, and U to turn round.

## Run it yourself
```
npm start      # then open http://localhost:8080
npm test       # needs Node 20 or newer
```
For trying things out, `?at=43.12,131.92` chooses the place and `&t=2026-02-10T08:20:00Z` the time. How it works: [docs/PLAN.md](docs/PLAN.md).

## Privacy
No accounts, no tracking, nothing kept. The map, hill and satellite servers are asked for the tiles around the tiger, and what you search
for and where the tiger is are sent to OpenStreetMap's search (Nominatim).

## Credits
- Map: © [OpenMapTiles](https://openmaptiles.org) © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, served by [OpenFreeMap](https://openfreemap.org)
- Hills: Terrain Tiles by Mapzen, AWS Open Data ([sources](https://github.com/tilezen/joerd/blob/master/docs/attribution.md))
- Land cover and greenness: MODIS, by NASA's Global Imagery Browse Services (GIBS), part of ESDIS
- Search: [Nominatim](https://nominatim.org), © OpenStreetMap contributors
- Time zones: [tz-lookup](https://github.com/darkskyapp/tz-lookup) (CC0)
- Drawn with [MapLibre GL JS](https://maplibre.org) ([its licence](vendor/maplibre/LICENSE.txt))
- The tiger, the movement and the map's look come from [Hejje](https://github.com/usr-canis/hejje)

## Licence
[GNU General Public License](LICENSE), version 3 or later. MapLibre and the data above keep their own terms.
