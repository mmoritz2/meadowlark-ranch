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

## Not certain

The label "Generated with AI" means that the maker used an AI tool. Which one, and whether its terms add anything to the
licence, is not said on the page. The licence given on the page is what this file relies on.
