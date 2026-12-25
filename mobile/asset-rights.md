# Who made what, and may it be sold

State of 25 December 2026. Made by listing every file the game fetched in a long session (start, all pages, mounts,
menus) and reading the credit file beside each. It is a working list, not legal advice: an adult has to go through
it before a release. The gate `runtimeAssetRightsCleared` stays false until then.

## May be sold, credit where asked

| What | From | Licence | Credit file |
| --- | --- | --- | --- |
| All horses, foals, the red, green and silver dragon | Animal Animator, changed by us | CC BY 4.0 (page says "Generated with AI") | `assets/models/akhal`, `assets/models/dragon-look` |
| European Dragon and the dragons that share its body | see its credit file | CC BY 4.0 | `assets/models/horse-imports/ATTRIBUTION.md` |
| Player's rider | Blender Studio, Quaternius and others | CC BY 4.0, CC0 | `assets/models/rider/*LICENSE.txt`, `*provenance*.json` |
| Residents, also far away | Microsoft Rocketbox | MIT | `assets/models/residents`, `assets/models/npc-distance` |
| Pets | several makers | CC BY 4.0, one CC BY 3.0, one CC0 | `assets/models/pets/ATTRIBUTION.md` |
| Trees, plants, rocks, props, most ground and building pictures, sky | Poly Haven, ambientCG, Quaternius | CC0 | the README beside each |
| Saddles, clothes, wings, scales, coats, manes, movements, buildings | ours | - | - |

## Not in a game that earns money

| What | Why | State |
| --- | --- | --- |
| Black Dragon by 3DHaupt (Black, Storm, Gloomflight, Elder, Polaris) | CC BY-NC, NoAI | still in the free web game; **not in the app**: its copy is made with `USE_RESTRICTED_BLACK_DRAGON=false`, and the files stay out |
| Horse by WildMesh 3D and everything made from it: `horse-imports/wildmesh-*`, `native-roster`, `horse-motions`, `horse-look` | CC BY-NC | **out of the game since 25 December**: no page loads a file or a line of its code any more, only tests do (`tools/old-horse.mjs`); **not in the app** |

The app copy is checked while it is packed: `mobile/runtime-assets.json` names what stays out ("MAY NOT BE SOLD",
"NOT ALLOWED IN EVERY COUNTRY"), and `scripts/stage.mjs` stops if the app's code still names one of these makers. A new file by somebody else is not recognised: check its licence by hand.

## To be looked at by an adult, or replaced

- Pictures made with FLUX.2 [dev] on our own computer: `assets/textures/realism` (roof, rock, boards, forest floor, two leaf
  pictures), `assets/textures/pastoral` (riding sand, bridle path), `ground_dirt.jpg`, `horse_fur.jpg`. Licence v2.0 (25 November 2025, read
  24 December 2026): section 2(d) allows its pictures "for any purpose (including for commercial purposes)", but section 4(a) forbids
  commercial use of "any data produced by" the model. The two do not fit together cleanly. Safest: CC0 scans in their place.
- Models made with Hunyuan3D 2 (`assets/models/*_textured.glb`, `horse_*_rigged.glb`): the licence (section 5(c)) does not allow its
  results in the European Union, the United Kingdom and South Korea. The app leaves them all out.
- European Dragon: the page (uploader Regina Cachoa) says CC BY 4.0, the file itself names Nonexistent 101 as its author, also with CC BY 4.0.
  Ask the uploader before a release whether both are the same maker.
- `assets/textures/waterfall/cascade-foam-v1.png` and `.webp` (the same picture, smaller), made with an image tool: check that tool's terms.
- `assets/arrival/1.webp` to `6.webp` (loading screen): photographs of our own running game, taken 24 December 2026. No dragon or horse with a non-commercial licence is in them.
- `assets/models/rider/connected/boots-*.json`: the shaft is ours, where the foot came from is not written down.
