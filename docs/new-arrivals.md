# New arrivals

122 things to buy with coins earned by playing. Four of them can be paid for in gems instead, if the player likes. One data file, `assets/boutique-catalog.mjs`, holds
every item (id, name, one line, picture, rarity, price, shelf). The shop and any later iPhone build
read the same file.

| Part | File |
| --- | --- |
| Item list | `assets/boutique-catalog.mjs` |
| Shelf, buying, saving, wearing | `assets/features/boutique.js` |
| Decorations, buildings, arena fences | `assets/boutique-decor.js` (drawn with `assets/boutique-kit.js`) |
| Rugs, wraps, plaits, hat covers, collars | `assets/boutique-wear.js` |
| Measuring a pet's neck for its collar | `assets/boutique-neck.mjs` (tested by `tools/test-boutique-neck.mjs`) |
| Saddle pads and bridles | colours in the item list, drawn by the game's own fitted tack |
| Riding trails, photo frames | `assets/boutique-trails.js`, `assets/boutique-frames.js` |
| Pictures of the items | `assets/boutique/<id>.webp`, photographed from the real models |
| Check that every item is real | `tools/qa-boutique.cjs` |

## Prices, with the sums

What the game pays today, read from the code:

| Source | Pays | Where |
| --- | --- | --- |
| New ranch | 150 coins, 3 gems | `ranch3d.html`, first save |
| Daily gift | 100 coins, 3 gems (200 and 6 with a VIP pass) | `ranch3d.html` |
| Welcome week, day 1 | 100 coins, 2 gems | features |
| News reward | 150 coins, 3 gems | features |
| Clean practice jump | 10 coins | `ranch3d.html` |
| Events | 150 to 1,500 coins, 1 or 2 gems | event table |
| Daily quests | about 60 to 140 coins, 1 or 2 gems | quest table |
| Photo quest / wildlife in the picture | 60 to 120 / 25 coins | `ranch3d.html` |
| Gem income the game aims for | about 18 gems a day | `ECON.gemsPerDay` in `account-economy.js` |

**First ten minutes.** 150 + 100 + 100 + 150 + 20 clean jumps x 10 = **700 coins**. 82 of the 122 cost
700 or less, and 15 cost 150 or less, so a first session can buy a collar (90), a lantern (120), an instant photo
frame (60) and polo wraps (180), 450 in all, with 250 left.

**A new rider's hour.** Three small events (150 + 180 + 220) + two quests (about 200) + 40 jumps (400) + a photo
quest and some wildlife (about 150) = **about 1,300 coins**. **A level 10 rider's hour.** Five events around 600
(3,000) + jumps and quests (about 500) = **about 3,500 coins**. These two are estimates from the tables, not
measured play.

| Price | Example | New rider | Level 10 |
| ---: | --- | --- | --- |
| 60 to 150 | instant photo frame, leather collar, jam-jar lights | first minutes | first minutes |
| 180 to 480 | wraps, plaits, hat covers, stable rug | 10 to 25 minutes | under 10 minutes |
| 900 to 1,300 | petal trail, lit rose arch, wave fences | 40 to 60 minutes | about 20 minutes |
| 1,800 to 3,200 | night-sky rug, velvet cape, lion fountain | 1.5 to 2.5 hours | 30 to 55 minutes |
| 7,500 | working windmill | about 6 hours | about 2 hours |
| 9,000 to 11,000 | grand horse statue, treehouse, winter lodge | 7 to 8.5 hours | about 3 hours |

**Two prices.** Nothing needs gems. Four things have a second price in gems, and the player picks which to pay:
moon and star fences and snow pony 3,100 coins or 12 gems, butterfly trail 3,600 or 14, Moonlight trail 6,200 or 24.
That is the game's own exchange (1 gem gives 260 coins) rounded down, so neither price is a trap: about an hour of play
for a level 10 rider for the first three and under two hours for the Moonlight trail, or 2.5 and 5 hours for a new
rider. In gems, at about 18 a day, less than a day for three of them and a day and a half for the Moonlight trail. A
snow pony taken away again gives back half of what was paid, in the same money.

**Everything together** is 127,990 coins: about 37 hours at 3,500 coins an hour. It is a wish list, not a
to-do list.

## Rules the shelf keeps

- Nothing on it changes how a horse rides, jumps or scores. A pad or bridle from this shelf only changes the look:
  the saddle room's piece keeps its bonus underneath, and choosing another one there shows that one again.
- No timers, no "last chance", no random boxes. Holiday pieces stay on sale all year.
- When there are not enough coins it says how many you have, and that is all.
- Dear items (1,500 coins or 10 gems and up) ask once before they are bought.

## Real money

Nothing on this shelf has a real-money price, and no product in the test store contains any of it. The test store
itself (`store.html`) is unchanged and still takes test keys only; the one addition is that each of its real-money
buttons now opens the grown-up check in `assets/grown-up-gate.mjs` first.

Everything has a coin price, so everything can be had by playing. The test store lists sample gem packs: if real
payments are ever switched on, the four pieces with a second price in gems could also be reached with bought gems.
