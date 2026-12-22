# Hand-shaped horses

    python3 tools/horse-look/build.py thoro akhal     # about 40 seconds a horse
    python3 tools/horse-look/build.py                 # all of them

Each run writes `assets/models/horse-look/<breed>.bin`, `-coat.webp`, `-relief.webp` and
the breed's entry in `manifest.json`. `assets/native-horse-look.mjs` lays them on the
game's skeleton when a horse of that breed comes into view; nothing is fetched for the
others.

| file | what it holds |
| --- | --- |
| `breeds.py` | what makes each breed itself: bone lengths, carriage, arch of the neck, back, quarters, legs, head, ears, muscle, hair, coat colours and markings |
| `anatomy.py` | muscles, tendons and veins, drawn by hand on a side and a front view |
| `shape.py` | turns the standing horse into the breed described |
| `coat.py` | paints the coat: solid coats with points, dapples and white marks, greys, leopard, blanket, Paint |
| `groom.py` | combs mane, forelock, tail and feather |
| `bake.py` | the relief picture and the light in the folds |
| `horse_source.py` | reads the horse underneath; stretches its bones |
| `build.py` | writes the files |

A breed with `proud=True` keeps its high neck in every gait (`createNativeHorseCarriage`): one bow from
ears to withers, never a hump. `muscle=dict(soft={...})` turns single muscles down by name, `neck=dict(slim=)`
thins the neck towards the poll, `barrel=dict(flank=)` fills the flank, and `tail=dict(beside=)` roots
hair next to the dock. `finish['bounce']` lets the light through a white coat and mane.

A new breed is one more entry in `BREEDS` and `COAT`. Lengths are metres on the source
horse (1.79 m at the withers); the game scales the finished horse to `withers`.

**In the air and on the shaded side.** `assets/native-horse-flight.mjs` holds the legs of a proud breed that flies: no new
clip, only poses out of his own jump and gallop (folded forelegs, trailing hind legs, a slow paddle, gathered at the
take-off, reaching at the landing). It runs only where `nativeLook.proud` is set and `rig.nativeFlying` is true. In
ranch3d.html such a horse glides down to land, as the dragon does. `neck.gullet` draws the underside of the neck and ends
the head's weight at the crease behind the jaw. A coat and mane with `bounce` lose most of the blue of the sky in shade.

## Moving to another body

The body underneath is still the WildMesh horse: its mesh, UVs, skeleton, skin weights,
eyes, tack and clips are CC BY-NC and may not be sold. What is ours, and what a move costs:

Kept as it is: everything in `breeds.py`, the muscle drawings in `anatomy.py`, all coat
painting, all combing, the relief baking. None of it knows a vertex number or a UV.

To be redone:

1. `horse_source.py`: the file, `TRANSLATION`, `SEAT`, the names in `CARRIAGE` and `FRAME`,
   and which mesh is body, eyes, hair and tack.
2. Landmarks: the drawings in `anatomy.py` fit a horse standing in this pose (withers 1.73 m
   high, muzzle at z 1.46). Another body has to be warped onto them once.
3. The areas in `shape.py` (`Field.move`, `Field.warp`) and the masks in `coat.Skin` are
   heights and distances on this standing horse; the ear, eye, nostril and tail joints are
   looked up by name.
4. `build.py` takes eyelashes and the first guess of mane and tail weights from the source
   hair, and counts hair vertices so they match it (`TOTAL`, `LIMIT` in `groom.py`).
5. All `.bin` files hold differences against this mesh, and the relief pictures use its UVs:
   build every breed again. The coat pictures use its UVs too.
6. In the game: joint names in `native-horse-look.mjs`, `native-horse-motion.js` and the
   gesture fitting, and new clips.
