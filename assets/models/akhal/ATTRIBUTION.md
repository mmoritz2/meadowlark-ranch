# Akhal-Teke body

File: `akhal.glb`. Used only while the address says `?body=akhal`. Made by `tools/akhal/make.py`.

## The model it is made from

"Akhal-Teke Stallion — Rigged & Animated 3D Model" by Animal Animator (animalanimator.com)
https://sketchfab.com/3d-models/akhal-teke-stallion-rigged-animated-3d-model-3d6e93ffd4154c308ee2e35cfde3bc42
Licence: Creative Commons Attribution 4.0 International (CC BY 4.0), https://creativecommons.org/licenses/by/4.0/
The licence allows commercial use and changes. It asks for the credit above, a link to the licence and a note of the changes.
The maker does not endorse this game. The model's page carries the label **"Generated with AI"**.

## Part by part

| Part | Comes from |
| --- | --- |
| Body shape, skeleton, skin weights | the model above; thinned from 105,098 to 36,000 / 13,000 / 4,200 triangles with our own decimator, belly smoothed, nostrils and skin folds made smaller, neck set higher (`tools/akhal/carriage.py`, `soft.py`) |
| Coat colour, relief, roughness, metal | the model above; baked onto a new layout of our own, the seam between head and neck, the belly and the lips repainted by our tool, dark painted shadows on shoulder and muzzle made lighter, the callus inside each foreleg in the colour of the leg (`paint.py`) |
| Eyes | shape ours (two spheres drawn by our tool), painted by the game's own eye shader (`assets/horse-eye-surface.js`) |
| Eyelashes and their picture | the model above, made smaller |
| Tail hair, mane and the picture of their strands | ours, drawn from nothing by `tools/akhal/locks.py`; they move with the model's bones |
| Tongue | the model above, thinned |
| `Akhal Trot`, `Akhal Gallop` | the model above ("Trot", "Run_Gallop"), one stride of each, neck straightened and set higher by us |
| `Akhal Walk` | ours (`tools/akhal/motion_walk.py`), made from the leg movements of the model's trot: four beats, longer on the ground, our own nod |
| `Akhal Canter` | the model's gallop again, with the neck set higher still; a placeholder |
| `Akhal Stand` | ours; the legs' standing pose is one frame of the model's "Chewing" |
| `Akhal Jump` | ours, put together from frames of the model's gallop; a placeholder |
| Places for seat, treads and bit | measured on this body by `assets/akhal-body.js` |

Nothing here comes from the horse by WildMesh 3D (CC BY-NC 4.0) that the other horses use: no mesh, skeleton, weights,
layout, picture, eye, movement or tack.

## The proud horse: Friesian black and pearl grey

Files: `akhal-proud.glb`, `proud-black.webp`, `proud-white.webp`. Made by `tools/akhal/proud.py` from `akhal.glb`, so the
credit, the licence and the note "Generated with AI" above belong to these files too.

| Part | Comes from |
| --- | --- |
| Body shape, skeleton, skin weights | the model above, reshaped by us (`tools/akhal/proud_shape.py`): heavier and rounder, shorter back, stronger legs, high arched neck, head 6 % bigger and turned in; the joints moved with it |
| Coat colours | ours, painted from nothing by `tools/akhal/proud_coat.py`; from the model's picture only the light and dark of the single hairs and the places of nostril and mouth holes, never its colours |
| Relief of the coat | the model above, folds and veins made much weaker |
| Mane, forelock, tail, feathers and the picture of their strands | ours, drawn from nothing by `tools/akhal/hair.py` |
| Eyes, eyelashes, tongue | as in the table above |
| Movements | those of `akhal.glb`, moved to the new places of the joints; their origin is the table above |
| Swing of the hair | ours (`assets/akhal-proud.js`); light on the hair: the game's own `assets/horse-hair-surface.js` |

No part of the shape, the hair or the coats was taken from the proud horses the game had before (WildMesh 3D, CC BY-NC 4.0).

## Not certain

The label "Generated with AI" means that the maker used an AI tool. Which one, and whether its terms add anything to the
licence, is not said on the page. The licence given on the page is what this file relies on.
