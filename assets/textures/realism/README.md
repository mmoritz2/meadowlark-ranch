# Wood, stone, stall floor and leaf sprays

Made from photographed scans by [Poly Haven](https://polyhaven.com), all CC0 1.0. `tools/ranch-scans.py SCANS assets/textures`
builds every picture here anew from the untouched 2k downloads; `manifest.json` names each scan, its makers and the hash of each file.

They replace, since 25 December 2026, a set made with an image generator whose licence is unclear for a game that is sold.
Names, size, patch size and mean colour are the same, so no material in the game had to change.

| Name | Surface | Scan | Patch | Mean sRGB | Normal scale | Roughness |
| --- | --- | --- | --- | --- | --- | --- |
| `siding` | Off-white painted upright boards | distressed_painted_planks | 2.4 m | 192, 188, 174 | 0.48 | 0.86 |
| `roof` | Weathered cedar shingles | wood_planks_grey, old_planks_02, weathered_planks | 1.8 m | 92, 87, 75 | 0.52 | 0.92 |
| `rock` | Grey bedded limestone | worn_rock_natural_01 | 3.2 m | 135, 132, 119 | 0.70 | 0.94 |
| `forest_floor` | Brown trodden earth (the menu's stall floor) | dirt | 2.0 m | 108, 96, 70 | 0.42 | 0.97 |

- Boards run upright, shingle courses and stone beds run level. Keep that in the UVs of a building.
- The roof's courses and upright joints are the ones `assets/ranch-roof-courses.mjs` (profile `cedar`) builds as real steps.
  Change one and the other must follow.
- Albedo is sRGB; normal (OpenGL, y up) and roughness are `NoColorSpace`.

## Leaf sprays

`foliage_branch_rgba.png` is a leafy branch put together from the single photographed leaves of the CC0 model `tree_small_02`;
`foliage_needle_rgba.png` is a fir spray laid from the photographed twigs of `fir_sapling_medium`. The branch wood is drawn.
Use sRGB, `ClampToEdgeWrapping`, `DoubleSide` and an alpha test near 0.40. See-through pixels carry the colour of the nearest
leaf, so the small mip levels have no light rims.

The `*_preview.jpg` files still show the retired set. Nothing loads them and they are not in the app.
