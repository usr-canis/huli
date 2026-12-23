# Huli: how to work on it

A game in the phone's browser. You are a male tiger, alone, wandering a world from which people have gone. What it
is and what comes next: `docs/PLAN.md`. The tiger's body and movement, and what was learnt: `docs/tiger.md`.

It is free and open source (GPL v3 or later): no ads, no paid features. Data free for non-commercial use may be used, with credit.

## The game
- Solitude and experience. No missions, story, score, map markers, or menus and words while he walks.
- No bars or numbers. Hunger, tiredness and wounds show in him: belly, head, pace, breath; and a little in colour and sound.
- A real tiger only. Look a fact up before building on it, and write the source in `docs/facts.md`. Nothing magical.
- Every journey starts at a different real place, anywhere tigers live or once lived. Never a fixed city, never Bengaluru. He is not told where.
- When he is truly hungry instinct takes over: he stalks, hunts and eats by himself while the camera follows. Then the player has him back. Most hunts fail.
- In a fight the player chooses: stand or leave.
- He does not die. Too long without food or rest, he lies down, the screen fades, and he wakes days later, thin and weak.
- Smell shows as faint trails that drift with the wind and fade. It is the one liberty taken with what is real.

## The world
- The real map in 3D: roads, buildings, water and hills from map data, kind of land and season from satellites, sun and moon calculated.
- Plants, animals, ruins, light and weather are drawn onto it by code, from rules that work anywhere. Nothing is placed by hand for one town.
- Plants and animals are the kinds recorded in that region. Where each one stands is simulated; never show a real record's position.
- The world's logic is kept apart from its drawing, so that other players may join later.

## Quality
- One piece at a time, finished, shown, and judged by the user before the next. No half-baked parts.
- One gait at a time, paws that plant, nothing that snaps. Touching the screen never changes his pace by itself.
- It must run in a phone's browser as plain HTML and JavaScript: no install, no build step.
- Look at pictures of every change to what is seen: snow, jungle, dry land and coast, by day and by night. Say what was not tried on a real phone.
- `npm test` before saying it is done.

## Working with the user
- Ask before building when a request can be read more than one way. Mock-ups or pictures before big changes.
- Short answers, plain words. Never merge to a released version or publish without a yes.
- This repository is public: no personal data, no one's trips or places.
