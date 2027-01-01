# Resident models, textures and motion

Everything in this folder is adapted from the **Microsoft Rocketbox Avatar Library**.

- Source: <https://github.com/microsoft/Microsoft-Rocketbox> (commit `0943055db6ec570bcef9f2c8b41c9e5467c808f9`), files fetched 2026-12-21 and 2026-12-22 from `raw.githubusercontent.com` over https, no account needed
- Author: Microsoft; the README credits Markus Wojcik of the original Rocketbox avatar team
- Licence: MIT, in full below. The repository README records the change to MIT in November 2020.
- Citation the authors ask researchers to use: Gonzalez-Franco et al., "The Rocketbox Library and the Utility of Freely Available Rigged Avatars", Frontiers in Virtual Reality, 2020.

[provenance.json](provenance.json) lists all 209 source files used, with upstream path, size and SHA-256. The
112 shipped files total 22.2 MB. No purchase, sign-in, game rip or Star Equestrian material is involved.

## What Meadowlark changed

- `<avatar>.glb`: head, body, hair and glasses joined into one mesh on one texture sheet, with four detail levels; the source skeleton and bone weights are kept.
- Some avatars are put together from two, on one skeleton: head and hair from one, body from the other. The list is in `tools/asset-gen/residents/mixes.json`. June's nose, lips, cheeks and jaw are also gently reshaped.
- `<resident>.webp`: that person's colour sheet. The source photographs are re-dyed region by region (shirt, trousers, coat, hair and so on) so no two residents dress alike. A shirt picture, a shirt slogan and a jeans tab from the photographed clothes are painted out.
- Complexions are tinted from the photographed skin, and some residents wear a beard or eyes photographed on another Rocketbox avatar, so that each person looks as they always did in the game.
- `<avatar>-nr.webp`: surface normal (red, green) and roughness (blue) from the source normal and gloss maps.
- `motion-f.bin`, `motion-m.bin`: idle, talk and walk motion capture, trimmed to the keys that matter.
- Hats, caps, riding helmets with their chin straps, scarves and the sheriff star are original geometry in `assets/resident-props.js`.

The build scripts are in `tools/asset-gen/residents/`.

## Who is who

| Rocketbox avatar | Residents |
| --- | --- |
| Business_Female_01 | tamsin |
| Male_Adult_07 head + Business_Male_04 | saddler |
| Delivery_Male_01 | hp_bjorn, qa_mattis |
| Female_Adult_01 | posy |
| Female_Adult_04 | ilse |
| Female_Adult_04, hair tucked under a hat | qf_sanna, rr_maren, rr_noor |
| Female_Adult_05 | cw_rosa |
| Female_Adult_07, hair tucked under a hat | bea, qo_juno, rr_vera, fr_merle |
| Female_Adult_08 | rosa, nell |
| Female_Adult_09 head and jacket + Female_Adult_07 | june |
| Female_Adult_11 | ada |
| Female_Adult_14 | qa_ruda |
| Female_Adult_17 head + Female_Adult_14 | marta |
| Female_Adult_15 | hesper |
| Female_Adult_17, hair tucked under a hat | bf_hanne, rr_isla, fr_tilda |
| Female_Child_01 | bf_lotte, qw_nel |
| Gardener_Male_01 | hollis, qw_bram |
| Male_Adult_02 | tomas, rr_finn |
| Male_Adult_03 head + Male_Adult_02 | qa_sten |
| Male_Adult_03 | rook, qf_ebbe |
| Medical_Male_01 head + Male_Adult_03 | stallkeep |
| Male_Adult_05 | wren, qf_ivar |
| Male_Adult_07 | almanac, qo_perrin |
| Male_Adult_08 | cw_pim, qo_hollis, rr_cass |
| Male_Adult_10 | cc_sol, qw_teiko |
| Male_Adult_11 | cc_dusty |
| Male_Adult_12 | bram |
| Male_Adult_14 | otto, cw_ned, rr_arlo, fr_anselm |
| Wood_Male_01 | bf_kip, rr_linus, fr_corin |

The `rr_` people are the eight riders of the other ranches in the races (`assets/race-riders.mjs`). They have no distance
pictures on purpose: they are only there while a race is on. The four `fr_` people keep the stalls of the little fair at
Cottonwood (`assets/fair/place.mjs`).

## Licence

```
MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
