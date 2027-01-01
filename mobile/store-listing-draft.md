# Meadowlark Ranch — App Store listing draft

**Development draft; not ready to publish.** Written on 27 December 2026 for the offline app edition that `npm run stage` makes. The numbers were counted in that edition on the same day: count them again before the text is used. Copy and screenshots must be checked against the final tested iOS build. Asset rights, metadata, privacy, signing, and device validation remain unresolved.

## Proposed listing text

Apple's limits: name 30 characters, subtitle 30, promotional text 170, keywords 100, description 4,000. `tools/test-store-listing.mjs` checks them.

**Name:** Meadowlark Ranch

**Subtitle:** Horses, pegasi and dragons

**Promotional text:** Your horse looks up when you come in. Saddle up, gallop through wildflowers, jump a course, or climb onto a pegasus and see the whole valley from above.

**Description:**

Your horse is waiting in the stall. Open the door and the whole valley is yours.

RIDE
Walk, trot, canter and gallop through meadows, woods, snowy hills and canyon country. Manes and tails move with every stride, hooves leave prints, and the tall grass parts in front of you. A shower comes over the hills, and when the sun is back a rainbow stands over the valley. The land goes with the year: blossom in spring, golden woods in autumn, deep snow in winter.

FIND YOUR HORSE
185 breeds to discover. Friesians with feathered hooves, tall Shires, spotted Appaloosas and small, shaggy ponies. Then the magic ones: unicorns, winged pegasi, horses with starlight in their coats, and dragons you can saddle. Some you buy with coins you earned, some you raise as foals, and some run wild until they trust you. Every month another horse is a guest at the inn: ride a little on ten days, and it goes home with you.

FLY
Pegasi and dragons really take off. Climb, glide, roll, flip, and land in a field you have never seen.

LOOK AFTER THEM YOURSELF
Get down from the saddle. Hold out an apple and your horse takes it from your hand. Brush until the coat shines, lead your horse on a rope, or just stand together for a while. No horse here ever starves or gets ill because you were away.

COMPETE
17 events: show jumping, dressage, races and more. Practise your jumps first, then ride for a ribbon. On a show day your horse dances to music while you give the signs in step with the tune. On a ride day you bring the post round, carry sacks to the mill, or catch a runaway and find out who is missing it. And at the little fair behind the inn you throw horseshoes, fish for wooden ducks and find out what a pony weighs.

Take your horse's picture in the photo studio: the valley holds still while you choose the pose, the light and the lens. Sixty pictures wait to be found for your six albums.

Somewhere in the valley five old stones wait for the evening. Follow the light, wake the lost hours, and bring them home to the Shadow Clock. And when the clock is whole, a round stone in the side of a hill begins to move…

MAKE IT YOURS
Choose your rider's face, hair and clothes. Give your horses 19 mane styles, 12 tail styles, and more than 100 things to wear. Or sit down at the saddler's bench and make your own saddle, pad, bridle and leg wraps, with your horse's name sewn on. Six ranches are waiting, from a thatched farm between apple trees to a log lodge in the snow. Walk into your own house at every one of them, choose the walls and the floor, and furnish it as you like, with a bed to sleep in and pictures of your horses on the wall. Build up yours, and let 20 kinds of pets come along, from a fluffy chick to a small dragon.

FOLLOW A STORY
A small foal is born with wings too weak to fly. She needs somebody. Around the year the ranch has its own feast days, with letters to deliver and gifts to find. On your rides you can pick wild herbs, and in Marta's copper kettle they turn into potions for your foals.

MADE TO BE CALM
No ads. No chat with strangers. No real-money purchases. Stories and letters can be read to you. You can play without the internet, and your ranch is saved on your own device.

**Keywords:** `horse,riding,pony,unicorn,pegasus,dragon,ranch,stable,foal,jumping,dressage,breeding,equestrian,pets`

**Category proposal:** Games, with Simulation and Adventure (or Family) below it. Whether it should be in the Kids category is for the publisher to decide: that category has extra rules about links, data and parental gates.

### Every sentence and what it stands on

| Sentence | Where it comes from |
| --- | --- |
| 185 breeds | `BREEDS3` of the app edition: 91 natural, 54 magic, 9 unicorns, 16 winged, 15 dragons |
| 17 events | `EVENTS3`: jumping, races, dressage and more |
| the show day with music | `assets/features/show-day.js`: three rides, all tunes our own |
| the shower and the rainbow | `assets/features/weather.js`, `assets/weather/sky-plan.mjs`: breeze, clouds, showers, storms, mist, snow in the mountains, a rainbow after rain; can be set to always fair |
| the old stones and the Shadow Clock | `assets/features/shadow-clock.js`, `assets/shadow-clock/rules.mjs`: five stones, five slabs, each shows a stone that still sleeps; the finished clock turns the day |
| the round stone | `assets/features/old-mine.js`, `assets/mine/`: opens when the clock is whole; a painted hall, a lake under glow-worms, five stones that sing, a horse that lives nowhere else |
| the photo studio | `assets/features/photo-studio.js`: poses, hour and weather, lens, looks, frames, stickers, six albums with ten pictures each; pictures stay on the device |
| the land through the year | `assets/land-year.mjs`, `assets/features/land-year.js`, `assets/falling-leaves.mjs`, `assets/wreath-road/winter.js`: follows the calendar, or stays at the season chosen in the settings |
| the little fair | `assets/features/fair.js`, `assets/fair/`: four games of skill at Cottonwood, free, no chance in them, rosettes paid once |
| the three ride days | `assets/features/ride-days.js`: The Tall Post, The Mill Run, Steady Now |
| more than 100 things to wear, 19 mane and 12 tail styles | the Market and Horse Style of the app edition (119 things) |
| the saddler's bench | `assets/features/bench.js`, `assets/own-tack.mjs`, checked by `tools/qa-bench.cjs`: paid with wool from the pasture rails and coins earned by playing |
| stories and letters read aloud | `assets/features/read-aloud.js`: the device's own voice; listen to it on a real phone first |
| 20 kinds of pets | `PETS3` |
| roll and flip | `assets/air-tricks.mjs` |
| hand feeding, brushing, leading | `assets/features/hands-on.js`, `assets/features/leading.js` |
| no horse starves or gets ill | horses have no hunger, thirst or grooming needs |
| the foal with weak wings | `assets/features/foal-tale.js` |
| wild herbs and Marta's kettle | `assets/features/kettle.js`, checked by `tools/qa-kettle.cjs` |
| feast days with letters | `assets/feasts-page.mjs`, `assets/features/letter-day.js` |
| no ads, chat or purchases, offline | `mobile/scripts/native-edition.mjs`: check again on a phone in flight mode |

Do not include Star Equestrian's name, branding, screenshots, artwork, or claims of equivalence in the listing. Meadowlark needs its own verified screenshots and identity. Do not claim a frame rate, minimum-device performance, an assigned age rating, full offline reliability, or cleared distribution rights without the corresponding evidence.

## Screenshot shot list

Capture these from the actual iOS build on supported device classes, with readable game UI and no development overlays. Do not substitute desktop captures for device acceptance evidence.

1. Gallop through wildflowers on the Friesian. “Ride into the wildflowers”
2. A pegasus above the valley. “Take off”
3. A horse taking an apple from the hand. “Be there for your horse”
4. A jump in a competition. “Clear every fence”
5. A dragon with its wings spread. “Ride a dragon”
6. The stall menu with the player's own horse. “Your horse is waiting”
7. My Horses. “185 breeds to discover”
8. Horse Style with a unicorn. “Make them yours”
9. The Market. “Always something new”
10. A magic horse at night. “Meet the magic ones”

Drafts of these pictures were taken on 27 December 2026 from the staged app copy in a computer's browser (2868 × 1320, the size for the largest iPhones). They show what the final ones should look like. **They are not the final ones**: those must come from the iOS build on a device.

Confirm every pictured breed, tack item, environment asset, and text is covered by the exact distribution permissions. Capture only content accessible in the submitted build. The app icon is made from the game's own horses (`tools/app-icon/`); the owner still has to choose between four drafts.

## Fields that still need the publisher

| Field | Current status |
| --- | --- |
| Publisher/seller and legal entity | Not provided or verified |
| Owned bundle identifier and signing team | Not configured; current identifier is for development |
| Apple Developer Program / App Store Connect | Enrollment and access not inspected |
| Support URL and reachable support contact | Not provided; must be published and tested |
| Privacy-policy URL and in-app privacy access | Not published; describe the final app and any later services accurately |
| Copyright statement and distribution permissions | Not cleared; see `release-status.json` and asset attribution records |
| Age rating | Not assigned; complete Apple's questionnaire against the final content |
| Price, territories, release timing | Not decided |
| App privacy answers | Not submitted; verify native SDKs and the final offline data flow |
| Device compatibility and screenshots | Requires Xcode build and physical-device validation |
| Reviewer contact and submission notes | Owner contact missing; no submission made |

## Candidate review notes after verification

“Meadowlark Ranch is a single-player equestrian game. This build uses bundled game resources and saves progress locally on the device. It has no login requirement, online chat, online clubs, advertising, tracking, or real-money purchases. Native social connectivity is disabled. Save export/import and a confirmed local-data reset are available in settings.”

Treat that paragraph as a checklist for the release build, not a statement already supplied to Apple. Replace or remove any sentence that the final app, plugins, or device test results do not support. Add accurate navigation steps, limitations, and the publisher's real review contact before submission.
