# The rider's gestures

The poses are numbers in `assets/rider-gestures.mjs` (every gesture is a few keys: where the hands go, how the fingers lie, how head and back turn).
`assets/rider-gesture-play.js` plays them in the game: over the pose in the saddle or on foot, with the reins in the other hand, the telephone and the guitar.

The little pictures on the page "Horse actions" (`assets/textures/rider-gestures/f.webp`, `m.webp`) are taken with

    NODE_PATH=… QA_URL=http://127.0.0.1:PORT node tools/rider-gestures/shoot.cjs OUTDIR
    python3 tools/rider-gestures/pack.py OUTDIR

A new gesture gets a row in GESTURES, a row in RIDER_EMOTES (`assets/features/bond-personality-emotes.js`), a place in ORDER (`shoot.cjs`) and GESTURE_PICTURES, and new pictures.
The horse's tricks on the same page (`horse.webp`, five in a row, order in HORSE_PICTURES) are photographed from the game's own bay in the studio page:

    NODE_PATH=… QA_URL=http://127.0.0.1:PORT node tools/rider-gestures/horse.cjs OUTDIR
    python3 tools/rider-gestures/horse.py OUTDIR

`assets/wave-back.mjs`: the people of the valley answer a gesture (ANSWER) and sometimes wave first; they move with the same poses, `residentHands` gives their bones the rider's names.
Everything here is our own work.
