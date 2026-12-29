# The body of all horses

Rights and origin: `assets/models/akhal/ATTRIBUTION.md`. Nothing of the WildMesh horse is used in it, and nothing may be.

- **Who wears it:** `PROUD_KINDS` in `assets/akhal-proud.js` (`coat` = the picture under the colour, `plain` = that picture is
  the breed's own look, `colors` = body and mane in the lists). `assets/akhal-switch.js`: `?body=old` shows everyone as before,
  `?body=proud` changes only the Friesians and the winged horses.
- **All other breeds:** `BREED_KINDS` in `assets/akhal-breeds.js`. A new breed: a row of measures in `breeds.py`, a row of colours in
  `breed_coat.py`, `python3 -I tools/akhal/breed.py KEY` (`--shape` or `--coat` for one of the two), a row in `BREED_KINDS`. A breed
  without a row of its own wears the shape of the breed it is founded on. Raise `BREEDS_BUILD` when files change.
- **Heavy horses and ponies:** a row with `outline=` does not stretch the Akhal-Teke by measures but traces the outline of a real horse:
  `KIND` in `outline.py` holds three of them (`draft`, `light`, `shetland`) in percent of the height at the withers, `outline=dict(draft=.7, light=.3)`
  mixes them. The feet stand around the same middle as every other horse's (`slide`), the hip stays nearly over the stifle (else the hind
  feet fly up), the neck is evened out left and right. `plume` = the bell of feather, `mane='up'` = the Fjord's mane, dark in the middle
  (`core` in `BREED_KINDS`). A changed file needs a new number in `PAINTED` (`assets/akhal-breeds.js`), a changed coat also `far_coats.py`.
- **Foals:** rows `foal` and `foal-sturdy` in `breeds.py` (short body, long legs, round forehead, woolly mane). `foalShapeOf` in
  `assets/akhal-breeds.js` says which breed's foal is a sturdy one; `foalProfile` in `assets/akhal-proud.js` puts the parents' coat
  on it. A foal is kept in grown size and scaled by .65 where it stands in the world.
- **The foal of the story:** rows `foal`, `foal-2` and `foal-3` are her three ages; her mother, and she herself when she is grown,
  is the game's own pegasus. `breed_coat.py` paints her three coats, then `foal_wool.py` lays the baby wool over them
  (`breeds/KEY-wool.bin`, listed with checksums in `foal-wool.json`). `assets/tale-foal-body.mjs` dresses her,
  `node tools/test-tale-foal.mjs` checks body, feet, wings and every act.
- **Natural coats:** `NATURAL` in `breed_coat.py`, painted by `breed.py --natural [NAME]`; which natural colour is shown as which
  painted coat: `assets/akhal-coats.js`.
- **Far away:** `assets/akhal-far.js` bakes six poses of a horse in small steps; `far_coats.py` puts all coats into one small picture.
  Run it after painting a coat and raise the number behind `far-coats.webp?v=`.
- **Coat, dye, markings, mane colours:** `assets/akhal-looks.js`. Markings are painted in metres on the standing horse
  (`PAINT`), one number per marking in `MARKS` / `MARKS2`; two-coloured manes in `MANES`; the hair over the hooves in `LEGS`.
- **Hair:** `assets/akhal-hair.js`; `_HANG.y` says what a strand is: 0 mane, 1 forelock, 2 tail, 3 feather.
- **Wings and horn:** `assets/akhal-wings.js`. Everything made on the horse while he moves goes through
  `inst.asMade(()=>...)`, which stands him still for that moment.
- **Shop wear:** `HOUSE` and `DRESS` in `assets/boutique-wear.js`; joints by their common names with `jointNamed` of
  `assets/horse-joints.mjs`, so one piece fits both bodies.
- **Flight:** `AKHAL_FLIGHT` in `assets/native-horse-flight.mjs` (which joint folds how far at take-off, in the air, for landing).
- **Movement:** `motion_paces.py`, `motion_act.py`, `motion_idle.py`, then `motion_make.py`; raise `AKHAL_MOVES_BUILD`.
- **Shape and pictures:** `make.py`, then `proud.py`; raise `PROUD_BUILD`.
- **Small pictures for the menus:** `HORSE_THUMB_KEYS=black,pegasus QA_URL=http://127.0.0.1:PORT node tools/native-roster/render-thumbnails.cjs`.

Coat fields added for the set of 29 December: `tiger` (zebra stripes, `bands()`), `shag` (winter hair as long as a finger, `shag()`), `horn` (colour of the hooves). A breed with `keep:true` in `assets/akhal-breeds.js` keeps its own picture under every colour (`laidOver` in `assets/akhal-coats.js`): paint its base, stripes, skin and hooves in one hue, or the dark parts turn blue or red when the horse is silver or copper.
