# The girl's grown hairstyles

Fifteen styles beside the three that came with her (ponytail, bun, crop): braids, buns, open hair, curls. Each is a file grown on
her own head, for bare hair (`STYLE.bin`) and for hair that comes out under a helmet (`STYLE-h.bin`), in `assets/models/rider/locks/`.
All shapes are made by the scripts here; nothing was downloaded.

| file | what it does |
| --- | --- |
| `rain.py` | reads her head and scalp from `rain-f.glb` |
| `clothes.cjs`, `clothes.py` | measure how far all her clothes reach → `clothes.npz`, `assets/rider-hair-body.mjs` |
| `locks.py` | a lock, a plait, a curl, a tube |
| `styles.py` | the styles, one function each |
| `build.py [style …]` | `python3 -I tools/rider-hair/build.py` writes the files |
| `look.html`, `shoot.cjs` | the viewer, and pictures from five sides: `QA_URL=… ROWS=open,helmet,gallop node tools/rider-hair/shoot.cjs OUTDIR long braid` |
| `pictures.cjs`, `pictures.py` | the little pictures on the Character screen → `assets/textures/rider-hair/` |

In the game `assets/rider-locks.mjs` wears them (called by `assets/rider-rain109.mjs`). What hangs down follows chains of points that
have weight, meet the air and the wind and lie on her clothes, her neck and her head. The game moves all hair once a frame
(`moveHair` from `assets/features/tack-wardrobe.js`), for riders nearer than 18 m; the others wear it at rest. The Character screen
has its own clock (`rig.hairStage`).

A new style: a function in `styles.py`, a row in `LOCK_STYLES`, its little picture, the safe-chat list (`QA_WRITE=1`). When a file that is
live changes, raise `BUILD` in `rider-locks.mjs` (and `?v=` in `hairPicture` for the pictures). Test: `node --test tools/test-rider-locks.mjs`.
