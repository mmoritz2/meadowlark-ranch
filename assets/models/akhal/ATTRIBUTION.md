# Akhal-Teke body

Files: `akhal-proud.glb`, `proud-black.webp`, `proud-white.webp`, `motion.bin`: the Friesians and all winged horses, in the game
since 24 December 2026. `breeds/*.bin`, `breeds/*.webp`: the shape and hair and the coat of every other breed, the Akhal-Teke among them; `breeds/coat-*.webp`:
natural coats that any breed may wear; `far-coats.webp`: all of these coats once more, small, for horses far away. In the game since
25 December 2026.
Made by `tools/akhal/make.py` (a first horse that stays outside the project), then `stand.py`, `lean.py`, `proud.py` and `breed.py`; the
movements by `motion_make.py`.

## The model it is made from

"Akhal-Teke Stallion — Rigged & Animated 3D Model" by Animal Animator (animalanimator.com)
https://sketchfab.com/3d-models/akhal-teke-stallion-rigged-animated-3d-model-3d6e93ffd4154c308ee2e35cfde3bc42
Licence: Creative Commons Attribution 4.0 International (CC BY 4.0), https://creativecommons.org/licenses/by/4.0/
The licence allows commercial use and changes. It asks for the credit above, a link to the licence and a note of the changes.
The maker does not endorse this game. The model's page carries the label **"Generated with AI"**.

## Part by part

| Part | Comes from |
| --- | --- |
| Body shape, skeleton, skin weights | the model above; thinned from 105,098 to 36,000 triangles with our own decimator, finer again round the mouth (46,484 / 13,000 / 4,200), belly smoothed, folds and ribs softer, neck set higher (`tools/akhal/carriage.py`, `soft.py`, `lean.py`) |
| Muzzle, lips and nostrils | shape ours (`tools/akhal/face.py`), pressed into the net of the model above, whose own mouth was torn on one side |
| Coat of the Akhal-Teke, and how it shines | ours, painted from nothing by `tools/akhal/lean_coat.py`; from the model's picture only the light and dark of the single hairs, never its colours |
| Relief of the coat | the model above; baked onto a new layout of our own, folds, veins and the relief behind the elbow smoothed (`paint.py`, `elbow.py`) |
| Eyes | shape ours (two spheres drawn by our tool), painted by the game's own eye shader (`assets/horse-eye-surface.js`), the one soft light on them ours (`assets/akhal-eye.js`) |
| Eyelashes and their picture | the model above, made smaller |
| Mane, forelock, tail and the picture of their strands | ours, drawn from nothing by `tools/akhal/hair.py`; they move with the model's bones and swing by our `assets/akhal-hair.js` |
| Tongue | the model above, thinned |
| All movements in the game: `motion.bin` | ours, worked out by `tools/akhal/motion_make.py` and played by `assets/akhal-motion.js`: standing, walk, trot, canter, gallop, curves, turning on the spot, stepping back, jump, grazing, rearing, pawing, looking about, nuzzling, tossing the head, bowing, kicking out. The path of every leg on the ground, the trunk, the neck and the tail are computed from numbers we chose. Three things were taken from the model above: how a leg folds in the air (its "Trot" and "Run_Gallop"), how helper bones at elbow, shoulder, chest and girth follow the upper arm, and eyelids and chewing (its "Chewing"). The model's own movements are not in the game |
| Places for seat, treads and bit, and the edge of each sole that must stay on the ground | measured on this body by `assets/akhal-body.js` |
| Wings, where a horse has them | ours: the game's feathered wings (`assets/feathered-wings.js`, `assets/wing-motion.mjs`), hung on this body by `assets/akhal-wings.js` |

Nothing here comes from the horse by WildMesh 3D (CC BY-NC 4.0) that the game had before: no mesh, skeleton, weights,
layout, picture, eye, movement or tack.

## The proud horse: Friesian black and pearl grey

Files: `akhal-proud.glb`, `proud-black.webp`, `proud-white.webp`. Made by `tools/akhal/proud.py` from the same first
horse and the same muzzle (`stand.py`), so the credit, the licence and the note "Generated with AI" above belong to these files too.

| Part | Comes from |
| --- | --- |
| Body shape, skeleton, skin weights | the model above, reshaped by us (`tools/akhal/proud_shape.py`): heavier and rounder, shorter back, stronger legs, high arched neck, head 6 % bigger and turned in; the joints moved with it |
| Coat colours | ours, painted from nothing by `tools/akhal/proud_coat.py`; from the model's picture only the light and dark of the single hairs and the places of nostril and mouth holes, never its colours |
| Relief of the coat | the model above, folds and veins made much weaker |
| Mane, forelock, tail, feathers and the picture of their strands | ours, drawn from nothing by `tools/akhal/hair.py` |
| Eyes, eyelashes, tongue | as in the table above; upper lids opened by 10 degrees, a third of the lashes left out and the rest shortened, the brown of the iris is ours (`assets/akhal-proud.js`) |
| Movements | the same `motion.bin`: it holds turns away from the standing horse, so he keeps his own neck in every gait |
| Swing of the hair | ours (`assets/akhal-hair.js`); light on the hair: the game's own `assets/horse-hair-surface.js` |

No part of the shape, the hair or the coats was taken from the proud horses the game had before (WildMesh 3D, CC BY-NC 4.0).

## All other breeds, from Shetland to Shire

Files: `breeds/KEY.bin` (where every point of the proud horse stands on this breed, and his own mane, tail, forelock and feather) and
`breeds/KEY.webp` (his coat). Made by `tools/akhal/breed.py`. The body, the joints and the weights are those of the proud horse
above, so his credit, his licence and the note "Generated with AI" belong to these files too.

| Part | Comes from |
| --- | --- |
| Shape of each breed | ours: the model above reshaped by the numbers in `tools/akhal/breeds.py` (height, length of leg, neck and back, depth, width, head), which we chose by what is generally known of each breed, not measured on another model |
| Coats: colour, dapples, patches, spots, blazes, socks, dorsal stripe | ours, painted from nothing by `tools/akhal/breed_coat.py` |
| Mane, forelock, tail, feather | ours, drawn from nothing by `tools/akhal/hair.py` |
| Movements | the same `motion.bin`; how long a stride and how far down the grass is, is worked out for each horse (`assets/akhal-motion.js`) |

## May it be sold? The whole picture, part by part

"Yes" means: the licence written down for it allows selling. "CC BY" always asks for the credit to be shown.

| What is seen on or around the new horse | May be sold | Why |
| --- | --- | --- |
| Horse body, bones, weights, skin relief, lashes, tongue | yes, with credit | CC BY 4.0, the model above |
| All coats, the shapes of all breeds, mane, tail, feathers, forelock, eyes, all movements, wings | yes | ours (three helpers for the movements from the model above, CC BY 4.0) |
| Saddle, pad, girth, stirrups, bridle and reins as this horse wears them | yes | ours, built by code (`assets/tack-collection-models.js`, `basic-riding-tack.mjs`, `tack-surface.js`, `akhal-rider.js`); no part of the WildMesh saddle is drawn on this body |
| Rider "Rain": face, body, hair, clothes she came with | yes, with credit | Rain Rig, Blender Studio, CC BY 4.0 |
| Riders made from the Human Base Meshes and from Quaternius, their animations | yes | CC0 |
| Rider "Canino" | yes, with credit | Canino3d Studio, CC BY 4.0 |
| Riding clothes and helmet | yes | ours, cut on the CC0 bodies or drawn by code |

Still in the game and **not** free to sell:

| Part | Why not |
| --- | --- |
| Foals (the little one of the story too), the club's prize horses, the horses far away in the landscape, the photographs of tack in the shop and `hero-horse.html` | made from "HORSE - Realistic 3D Model (DEMO FREE)" by WildMesh 3D, CC BY-NC 4.0 |
| All movements in `horse-motions/`, also those of the older artist horses | same licence, says `horse-motions/README.md` |
| The three horse-shaped dragons | their body is the WildMesh horse; scales, wings and horns are ours |
| Black Dragon | 3DHaupt, CC BY-NC 4.0, and its maker forbids use with AI |
| Fjord Pony and "unicorn" (maryna287887) sculptures in `horse-imports/` | not used by the game as far as we found; CGTrader Royalty Free with a "no AI" condition, so leave them out of a shop version |

`?body=old` in the address shows all horses as they were, to compare: a version for sale must leave that out, and with it the folders
`horse-look/`, `horse-imports/`, `horse-motions/`, `native-roster/` and `dragon-look/`.

## Not certain

The label "Generated with AI" means that the maker used an AI tool. Which one, and whether its terms add anything to the
licence, is not said on the page. The licence given on the page is what this file relies on.

Not traced, so do not count on them before somebody has looked: the foot of the riding boots
(`rider/connected/boots-*.json`: the shaft is drawn by us, the file does not say from which model the foot was taken);
the old props `saddle2_textured.glb`, `saddle_en_textured.glb`, `rider_seat_textured.glb` and the other `*_textured.glb`
files (hay bale, barrel, trough, cactus, bushes): no source is written down. The two old saddles are loaded by the game but
are not drawn on this body.
