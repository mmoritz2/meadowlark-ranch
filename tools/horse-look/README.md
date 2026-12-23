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
the head's weight at the crease behind the jaw; `neck.line` adds soft bows to it (without `line` the underside is almost a
straight line, as it was before 2026-12-22 17:20). A coat and mane with `bounce` lose most of the blue of the sky in shade,
`socks` whitens the coat under the feather so that its edge melts into the leg.
He comes down nose up with bent legs and opens them over the last metre (`reach`, `stand`, `pitch` in the flight module).
`assets/native-horse-tail.mjs` lets the tail of a proud breed stream back at the gallop and in the air, clear of the hind
legs, and `PROUD_RUN` in `native-horse-look.mjs` lifts his neck at the gallop and takes the nose in a little, so that the crest
stays one bow. `supple=` in a breed (`Horse.supple`) keeps his breast whole: a point of the skin may follow four joints only,
and cutting the fifth off hard tore the skin above the breast at the gallop and when grazing; there it fades out instead. That
share of the hollow hangs on a joint of its own (`BREAST`), which `PROUD_BREAST` pushes forward at the gallop and in a landing.
All other breeds keep `Horse.soften` and come out bit for bit as before.
Under a long loose mane the saddle and pad take nothing from the neck (`tackWeight` in `tack-collection-models.js`): they stay
on the back when he grazes. The dye of a proud horse runs down to the horn of the hoof (`nrFeather`), since white hair would
show through a dyed feather.
Hair that hangs over the rein (`finish.reinOver`) also gets its own bridle: `assets/tack-long-mane.mjs` lays the headstall
tight round the head behind the ears and hangs the resting rein in one loop that ends under the mane.
`feather.silk` draws both ends of a lock with loose hair tips and keeps every lock outside the skin. `Atlas.over_the_edge`
runs the coat a few texels over the border to the eye sockets, which lie under the legs in the source layout; without it a
dark dotted line shows down the inside of a white leg.
The tail layer must take its turns off before the mixer starts an action (`beforePose`), and put them on again after one ends
(`again`): the mixer keeps the pose it finds as the bone's own, and the tail would stand up straight after a few changes of gait.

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
