# Huli: how to work on it

A web page for the phone: you run as a tiger on the real roads of the world, to see the world from its map. That is all of it.
What it does and where the data comes from: `docs/PLAN.md`. The tiger's body and movement: `docs/tiger.md`.

It is free and open source (GPL v3 or later): no ads, no paid features. Data free for non-commercial use may be used, with credit.

## What it is
- Exploring only. No game: no hunger, hunting, fights, other animals, missions, score or badges.
- He stays strictly on the roads. He changes road only where roads really meet; a bridge or tunnel is not a junction.
- Go, Brake, Left, Right, U-turn. With no turn asked for he goes straight on; at a dead end he turns round. Up to 60 km/h.
- Speed, distance and time show, and the place and road he is on; a tap on the road's name shows all the map knows of it.
- Wander: he goes his own way and one only watches. Never round in circles, never over ground he has been on while there is another way (`Wander`).
- Real sun and moon, with its phases, at that place and time. Time and season are the real ones until changed in the small settings button: any hour, sunrise, sunset, any month.
- Anywhere in the world: a random town each time, another at a tap, or one searched for. No fixed city.
- The map is in 3D: houses with windows, trees and hills. Never plain: land in its own colours, lit streets and windows at night.

## Look
- The map fills the screen. Only the controls are large; everything else is a small pill.
- With a mouse and keyboard there are no control buttons: the arrows do it.

## Quality
- One spacing scale, 8, 16 and 24 px; everything on the page's edges lines up.
- One gait at a time, nothing that snaps or jumps. Touching the map never changes his pace.
- Plain HTML and JavaScript, no build step. It must run in a phone's browser.
- Every fix to roads or movement gets a test that fails without it. `npm test` before saying it is done.
- Look at pictures of every change to the screen: a big city, hills, coast, by day, at sunset and at night. Say what was not tried on a real phone.

## Publishing
- Everything on `main` that passes the tests goes online by itself (`.github/workflows/pages.yml`). So push to `main` only what is meant to be public.

## Working with the user
- Ask before building when a request can be read more than one way. Short answers, plain words.
- This repository is public: no personal data, no one's trips or places.
