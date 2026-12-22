# Ground layer attribution

All sources are [Poly Haven](https://polyhaven.com) textures released under
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/): free for any use,
commercial included, with no attribution required. Credit is given anyway.
Downloaded over https from `dl.polyhaven.org` (1k JPG) on 2026-12-21; each file
matched the MD5 published by the Poly Haven API.

| Layer | Source | Author | File | Bytes | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| 0 trail | [rocky_trail_02](https://polyhaven.com/a/rocky_trail_02) | Amal Kumar | rocky_trail_02_diff_1k.jpg | 869368 | 0e4ecfdde26be06d79356e883e69267fe757f24be0f94af932e53a4b583bded1 |
| | | | rocky_trail_02_nor_gl_1k.jpg | 1400149 | 8c3dfad18e97ad8369c9c6832cae34671bb5d44f86f65f3b068a33b475eca1e1 |
| | | | rocky_trail_02_disp_1k.jpg | 557612 | fbdb1126c0673463fe0671932d655b139b115dd5d1b7505d029a0ee194ea4b5f |
| 1 arena sand | [playground_sand](https://polyhaven.com/a/playground_sand) | eye-candy.xyz | playground_sand_diff_1k.jpg | 899067 | 088d1ec47d0caec5c66dc84354ab5ed7cc8ae65d864529d020591f9a62993e2f |
| | | | playground_sand_nor_gl_1k.jpg | 1282042 | b652bc852532a4423a63e01f32f8961ecf9b99be54244a23f03e14c5202743bf |
| | | | playground_sand_disp_1k.jpg | 364946 | 5758d50afd7be0889b40080c91ee9cc62b6c85d4de0f2b9f868183620b753bc0 |
| 2 pebbles | [ganges_river_pebbles](https://polyhaven.com/a/ganges_river_pebbles) | Amal Kumar | ganges_river_pebbles_diff_1k.jpg | 868952 | 8a52d8712e8fc184eee1f8fd4598f051c9d82dfa00371b1b88e1d2c7518faa56 |
| | | | ganges_river_pebbles_nor_gl_1k.jpg | 1212799 | 80ea9d0cf01402632e1161def4d4f4efc99df21c5382de90c8c16ee827ea7735 |
| | | | ganges_river_pebbles_disp_1k.jpg | 411390 | 839c30aedb5c9c8898cc525f8c1ca9340f8beb3893475e8073b7875a4832fa9e |
| 3 woodland floor | [forrest_ground_01](https://polyhaven.com/a/forrest_ground_01) | Rob Tuytel | forrest_ground_01_diff_1k.jpg | 833711 | 3dd6875cb3908e022a3c45ebbffa5e84c670ff2691fbbb6dc9ea4bff88523800 |
| | | | forrest_ground_01_nor_gl_1k.jpg | 1428763 | 32528a7cdee962cc0b248ee4023a74d0df175737ea90e1eb425122351e0bdab4 |
| | | | forrest_ground_01_disp_1k.jpg | 321227 | a1ce10a2426d20d7fec2e48efa255638055922c809ff3ea03067257c0a594953 |

## Changes made here

- `ground_albedo.webp` stacks the four colour layers (1024 px each), in the order
  above, so one image fills one texture array. Broad exposure was flattened so
  tiling cannot be read; leaves and litter were healed out of the sand; trail,
  sand and woodland means were graded to plausible daylight albedo.
- `ground_relief.webp` stacks the same layers at 512 px: normal X, normal Y (GL
  convention) and height, used for height-based blending.
- `snow_diff.webp` is the already resident Poly Haven `snow_02` colour map (see
  `../cold/manifest.json`), healed of twigs and shadow marks and reduced to 1k.
