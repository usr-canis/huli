# The tiger

`src/tiger/tiger.js` holds his movement and drawing, `src/tiger/tiger.json` his body: about two metres long, x forward, y left, z up,
one unit a metre. `tools/tiger/body.py` (numpy, scikit-image) makes the body again.

- `new TigerKit.Mind()`, then `step(dt, speed, parked, calm)`: chooses the gait or the rest, and fills `pose`. Speeds are those of
  Hejje's map, about 8.6 times his real metres a second (a real walk of 1.4 m/s is 12). Real speeds come with the new scene.
- `TigerKit.make(canvas, body).draw({pose, yaw, pitch, scale, dark, …})`: draws him, stripes painted by position, not from a picture.

## What was learnt making him
| What looked wrong | Why | What fixed it |
|---|---|---|
| Doing push-ups | The body bobbed with the legs | Paws plant and push back; the back stays level |
| Half baked | Two gaits averaged, so steps came out half as long | One gait at a time, changing within a second |
| Toy-like | Too round, head too large | Longer and leaner, deep chest, tucked belly, smaller head |
| Runs fast when touched | Touches drove his clock | His own clock |
| A lollipop from behind | Stiff tail, rump wider than the waist | A hanging, swinging tail and a fuller waist |
| Hind legs too far apart | They pushed off spread | Close under the body at push-off, open only as they swing forward |

Walk and trot follow film of tigers. The run follows slow film of a **cheetah**: a tiger is heavier and flexes its back less, so
find film of a galloping tiger before he is seen running up close.

## Not made for close up
He was made to be seen small, from behind and above. His face, fur, paws and jaw need making anew.
