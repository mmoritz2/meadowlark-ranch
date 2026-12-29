# Getting Meadowlark Ranch onto the App Store

Rules checked on Apple's own pages on 21 December 2026. Apple changes them, so check again before sending anything in.

**ADULT** means a grown-up has to do that step, because it needs a signature, money, or a legal name.

## Where we are

The game runs as a real iPhone app **in the iPhone Simulator on a Mac**. It has never run on a real iPhone. It is not ready to send to Apple.

### Done

- [x] The app builds and opens on iOS 27 (it used to crash straight away).
- [x] The game of 28 December 2026 builds for a real iPhone in the final (Release) setup without errors: 412 MB, not signed, so it can't be put on a phone yet (that needs step 1 or 2 below).
- [x] Riding, turning, jumping and the menus work with touch.
- [x] Nothing important hides behind the camera cut-out.
- [x] The app is about 40% smaller: unused files are left out.
- [x] No store, prices, accounts, chat or clubs in the app version.
- [x] The app has the game's own icon, not the sample one: drawn at 1024 pixels from the game's own horse (`tools/app-icon`).
- [x] The first moments fit together: start screen, empty page and loading picture are the same dark green.
- [x] **We know of nothing in the app that is "non-commercial only" any more** (25 December 2026). Every horse has a new body that may be sold (CC BY 4.0), the old horse is out of the game, and the five black dragons use a body that may be sold. Packing leaves the old files out by name, and stops if the app's code still names their makers. It cannot recognise a new file from somebody else, so every new model still needs its licence checked.
- [x] **All names are our own** (26 December 2026). About 40 names that sounded like another horse game were replaced, and a test stops them from coming back.
- [x] The art credits page names every artist and says what we changed.
- [x] No gift codes, no club buttons that lead nowhere, no links to a website in the settings.

### Must be fixed first

- [x] **The ground, stone, roof, wood and leaf pictures are free scans now** (25 December 2026, `tools/ranch-scans.py`). The old ones came from an image tool
  whose licence contradicts itself; no page loads them any more and packing leaves them out.
- [ ] **Photo studio on a real iPhone:** take a picture, tap *Save or share*, choose *Save Image*. The phone asks once whether the game may add photos (text in `Info.plist`). An adult decides whether children may also send pictures on through the phone's share sheet.
- [ ] **An adult reads the whole rights list once** (`asset-rights.md`), with the three things still open there: the foam picture in the
  waterfalls, the maker of the European Dragon, the foot of the riding boots.
- [ ] **Try it on a real iPhone.** Is it smooth? Does it get hot? Does it run out of memory? The Simulator cannot answer these.
- [ ] **Loading still takes too long.** Better since 26 December 2026, but not good enough: about 25 seconds on a Mac (it was 32) and about
  29 seconds in our iPhone stand-in on a Mac (it was 40). A new player can dress the rider after about 10 to 12 seconds, while the
  ranch is still being built. On the website the first visit downloads about 147 MB
  (it was 180). A real iPhone has not been measured.
- [ ] **The website needs another home before it earns money (an adult decides).** GitHub Pages, where it lives now, is free but
  [has limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits): a site may be 1 GB at most (ours was
  about 1.6 GB, since 26 December 2026 it is about 0.6 GB), about 100 GB may be downloaded in a month (roughly 680 first visits), and it may not
  be used to run an online business. The iPhone app brings its own files and does not need it.
- [ ] **Loading may need more memory than an iPhone gives.** Better since 25 December 2026: in our stand-in on a Mac the highest point was
  4 GB and more, now it is about 2.3 to 2.6 GB. When the browser clears up often, it is about 1.7 GB while loading and 1.5 GB after it. People report that
  iPhones close a page somewhere between 1.5 and 3 GB. Only a real iPhone can tell.
- [ ] **Try it on an iPad**, or make the app iPhone-only.

## Steps for an adult

1. [ ] **ADULT: Try it on your own iPhone first. This is free.** Sign in to Xcode with an Apple Account, plug in the phone, press Run.
2. [ ] **ADULT: Join the Apple Developer Program.** 99 US dollars **every year**. You must be a legal adult where you live. If the game's maker is younger, a parent or guardian joins with their own Apple Account and legal name. That name shows on the App Store.
3. [ ] **ADULT: Choose the app's permanent ID** (now `com.meadowlarkranch.development`, only a test name). It can't be changed after the first upload.
4. [ ] **ADULT: Set up signing** in Xcode with the new account.
5. [ ] **ADULT: Privacy policy and support page.** Both must be real web pages, with a way to contact a grown-up. The privacy policy must also be easy to find **inside** the app. We don't have that link yet. First texts for both are in `privacy-and-support-draft.md`.
6. [ ] **ADULT: Answer the age rating questions** truthfully. Apple works out the age (4+, 9+, 13+, 16+ or 18+).
7. [ ] **ADULT: Answer the other forms:** privacy labels, encryption, and whether you are a "trader" in the European Union.
8. [ ] **ADULT, only if anything is ever sold:** the Paid Apps Agreement, bank details and tax forms. A free app with nothing to buy does not need these.
9. [ ] **ADULT: Get advice about age-check laws.** Some US states (Texas, Utah, Louisiana) have new rules for apps. Apple explains its tools, but it can't give legal advice.

## Steps we can do ourselves

- [ ] Screenshots, a description and keywords. Only show what is really in the game.
- [ ] Test with friends through TestFlight (needs step 2).
- [ ] Final check of the app name, icon and opening screen. The owner has not chosen between the four drawn icons yet.

## Where today's game would break Apple's rules

The app version leaves most of these out. This table matters if we put them back.

| In the game | What Apple says | In the app now |
|---|---|---|
| **Test store** with prices in dollars and a Stripe checkout | Things used inside the game must be sold with Apple's In-App Purchase. Unfinished or test parts are not allowed. | Left out |
| **Summoning** (random horses and tack) | Fine while it only uses coins and gems earned by playing. If anyone can **buy** the gems, it is a loot box: show the odds before buying, and the age rating is at least 9+. | In, earned coins and gems only, odds shown |
| **Chat and clubs** | Needs a word filter, a report button, blocking, and a person who answers. Chat also changes the age rating. Ours uses a public server anyone could read, so it needs replacing. | Left out |
| **Accounts** | If you can make an account, you must be able to delete it in the app. | Left out |
| **Gift codes** (in Settings) | Apps may not use their own codes to unlock things. Ours are free gifts, but Apple may still object. | Left out |
| **Links to artists' web pages** (credits) | Fine in a normal app. In the Kids Category, a grown-up check must come first. | **Still in** |
| **It is a web page inside an app** | It must feel like a real app, not just a website. | Works offline, saves on the phone |

## One big choice: Kids Category or not?

| | Kids Category | Normal category (Games) |
|---|---|---|
| Good | Parents trust it | Fewer extra rules |
| Extra rules | Pick an age band (5 and under, 6-8 or 9-11). No links out or buying without a grown-up check. No ads or tracking by other companies. Hard to leave later. | Can't say "for kids" in the name or description |

Our suggestion: start in Games with an honest age rating and nothing to buy. An adult should decide.

## The safety switches

`release-status.json` has a switch for each big step. **They are all still off, and that is correct.** Only turn one on when there is proof. `npm run release:check` fails on purpose until then.

## Apple's pages

- Rules: https://developer.apple.com/app-store/review/guidelines/
- Joining: https://developer.apple.com/programs/enroll/
- Age ratings: https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions/
- Kids' apps: https://developer.apple.com/kids/ and https://developer.apple.com/app-store/parental-gates/
- Age-check laws: https://developer.apple.com/support/age-assurance/
- What is changing soon: https://developer.apple.com/news/upcoming-requirements/
