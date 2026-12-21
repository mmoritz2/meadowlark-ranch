# Building the residents

The townspeople come from the Microsoft Rocketbox Avatar Library (MIT). See
`assets/models/residents/ATTRIBUTION.md` for the licence and `provenance.json` for every source file.

`residents.json` is the casting sheet: which avatar plays each resident, which clothes are re-dyed
to which colour, and any hat, scarf or badge.

1. Put each avatar's FBX and TGA files in `AVATARS/<Avatar_Name>/` and the clips in `CLIPS/`.
2. In a scratch folder outside the repository: `npm install three@0.160.0 meshoptimizer@0.21.0`, then copy these scripts in.
3. `node build-geometry.mjs AVATARS OUT` and `node build-motion.mjs CLIPS OUT`
4. `python3 -I build-textures.py AVATARS OUT [resident ids]` (needs numpy, scipy and Pillow)
5. Copy `OUT` into `assets/models/residents/`, then from the repository run `node tools/asset-gen/residents/build-cast.mjs`.
6. Re-bake the distance views with `tools/asset-gen/bake-npc-distance.cjs`, and bump the `residents-1` stamp wherever it appears.

A new resident needs a line in `residents.json`, an entry in `npc-distance-definitions.json`, and steps 4 to 6.
Anyone without a line borrows another resident's looks, so a new character is never missing.
