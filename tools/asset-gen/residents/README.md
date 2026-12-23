# Building the residents

The townspeople come from the Microsoft Rocketbox Avatar Library (MIT). See
`assets/models/residents/ATTRIBUTION.md` for the licence and `provenance.json` for every source file.

`residents.json` is the casting sheet: which avatar plays each resident, which clothes are re-dyed
to which colour, and any hat, scarf or badge.

`mixes.json` lists avatars put together from two: `head` brings only head and hair, `top` also the upper
clothes, onto the `base` body and skeleton. `shape` gently reshapes a face. `hat` is for tied-up hair under a hat:
what lies above the brim is tucked inside the crown, and `cut` leaves out a bun. Anyone with tied-up hair and a hat
needs such an avatar; `node --test tools/test-resident-hats.mjs` puts every hat on and looks for hair outside it.

Besides clothes, `ops` can say `skin` (complexion), `hair...`, `brows` (0 to 1, darker), `creases` (0 to 1,
laughter lines), `eyes` (the avatar whose eyes to use), `iris` (eye colour), `chest` (one skin colour in an open
collar) and `beardof:<Avatar>` (a beard photographed on another
avatar). Order matters: hair and brows, then `skin`, then `beardof`, `eyes` and clothes.
The painter reads the finished model to find the loose pieces of hair on the head sheet, and dyes every piece whole.

The three distance levels are made without the clothes nobody can see (linings, shirt tails under a cardigan), or a
coarser cardigan would let them through as patches. Loose hair keeps one copy of every strip, facing away from the head.
`node --test tools/test-resident-detail-levels.mjs` checks both.

Before giving anybody a new avatar, compare them with how they look in the game now: skin, hair, beard, age and
the colour of their clothes should stay theirs.

1. Put each avatar's FBX and TGA files in `AVATARS/<Avatar_Name>/` and the clips in `CLIPS/`.
2. In a scratch folder outside the repository: `npm install three@0.160.0 meshoptimizer@0.21.0`, then copy these scripts and `mixes.json` in.
3. `node build-motion.mjs CLIPS OUT`, then `node build-geometry.mjs AVATARS OUT` (it looks at everybody in frames of the clips)
4. `python3 -I build-textures.py AVATARS OUT [resident ids]` (needs numpy, scipy and Pillow)
5. Copy `OUT` into `assets/models/residents/`, then from the repository run `node tools/asset-gen/residents/build-cast.mjs`.
6. Re-bake the distance views with `tools/asset-gen/bake-npc-distance.cjs`, and bump the `residents-4` stamp wherever it appears.

A new resident needs a line in `residents.json`, an entry in `npc-distance-definitions.json`, and steps 4 to 6.
Anyone without a line borrows another resident's looks, so a new character is never missing.
