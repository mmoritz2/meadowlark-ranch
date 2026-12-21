# Meadowlark Ranch: native development foundation

This directory packages the existing game as an offline Capacitor 8 iOS app. It includes an Xcode project, a locally generated web bundle, native save storage, and lifecycle hooks. It is **not an App Store release**. It has been built with Xcode 27.2 and played in the iPhone 17 Simulator (iOS 27.2). It has not been archived, signed, or run on a physical device. What is left, in plain words, is in [APP-STORE-CHECKLIST.md](APP-STORE-CHECKLIST.md).

## Build locally

Use Node 22 or later. From this directory:

```sh
npm ci
npm test
npm run stage
npm run verify
npm run ios:sync
npm run release:check
```

The last command deliberately exits unsuccessfully while release evidence is missing. To run it in the Simulator without signing:

```sh
xcodebuild -project ios/App/App.xcodeproj -scheme App -destination 'platform=iOS Simulator,name=iPhone 17' \
  -packageAuthorizationProvider netrc CODE_SIGNING_ALLOWED=NO build
```

`-packageAuthorizationProvider netrc` matters the first time: without it Xcode may ask the keychain for a GitHub login that the public Capacitor package does not need, and wait until somebody answers.

For a real device, open `ios/App/App.xcodeproj` in Xcode 26 or later, select an owned bundle identifier and development team, and build on a device. The iOS deployment target is 16.4 because the game's import maps require that WebKit version. Landscape orientation is configured for iPhone and iPad. The current bundle identifier is an unregistered development placeholder.

`npm run stage` copies a conservative runtime bundle into ignored `www/`, bundles the native bootstrap with esbuild, and writes `bundle-manifest.json` with file sizes, SHA-256 hashes, current raw source paths, the Git revision, required runtime inventory, compiler input paths and pre-build package/compiler hashes. `verify` rejects a stale but internally intact bundle; it does not independently reproduce transformed compiler output. Only a directory marked as generated is replaced. `npm run ios:sync` stages the current game source again and copies it into the ignored iOS `public/` directory. Re-run sync after game edits. Never add a production `server.url` pointing at the website.

The staged-browser smoke can be run with the installed Playwright path:

```sh
PLAYWRIGHT_PATH=/path/to/playwright node scripts/smoke.cjs
```

It uses an isolated browser profile, denies external HTTP requests, traps WebSockets, loads the approved horse, opens the primary panels, checks save reload and lifecycle behavior, and writes ignored `verification/` artifacts. A browser pass does not establish native plugin behavior, device performance, or App Review acceptance.

## Source integration

The source game and website are unchanged by staging. `scripts/stage.mjs` adapts **generated copies only** and fails if key integration points move:

- Add `native-bootstrap.js` before the game module, then await `window.MeadowlarkNative.ready` before running that module. A native storage read failure blocks startup rather than silently replacing an existing ranch.
- Route the game's registered local-storage keys through `window.MeadowlarkNative.storage`, whose API is synchronous after hydration.
- Use `await MeadowlarkNative.reload()` after imports. It waits for verified durable writes before navigating. Confirmed reset uses `storage.clear()` followed by the same barrier; it clears registered save, photo, and feature keys and removes their recovery copies.
- Keep `SOCIAL=false` and skip the six social/club feature installers in this native edition. Existing named profiles must not reconnect to the public MQTT broker. The website retains its current social behavior.
- Apply `scripts/native-edition.mjs`: no store feature, no account requests, no prices, and no links to pages that are not in the app. Staging stops if any of that text comes back.
- Open pages inside the app (`tack-studio.html`, `breeds.html`, `credits.html`) in the same window after the save is on disk. iOS cannot open the app's own pages in a new tab. Web addresses still open in Safari.
- Start new native saves at the existing Medium graphics preset. Preserve any saved quality choice. Device profiling is still required.
- Attach pause/resume hooks through `MeadowlarkNative.attachGame({pause,resume})` after the game initializes. Pause stops the render loop, releases input and audio, and flushes saves; resume resets the clock before rendering. Background and foreground events also emit `meadowlark:pause` and `meadowlark:resume`.

The bridge is deliberately small. If boot, feature-installation, storage, or input APIs change, update the staging adapter and repeat verification. It does not claim to suspend every future timer or background task automatically.

## Save behavior

The native backend uses the official Filesystem plugin in iOS's persistent Library directory, with `meadowlark-save-a.json` and `meadowlark-save-b.json`. It never writes to the user's Safari storage or existing browser profile. A first native installation may migrate only the same app WebView's registered keys; Safari and the native app have separate origins, so Safari progress requires an explicit export/import.

Registered keys are listed in `src/save-store.mjs`: the main ranch, photo journal, VR control preference, tutorial hint, the HUD goal preference, and the registered feature progress keys. Unknown writes fail explicitly. Add new legitimate keys to that list when adding a saving feature.

Writes are coalesced, serialized, checksummed, read back, and alternated between snapshots. Hydration chooses the newest valid revision. One intact snapshot recovers an interrupted write; two damaged snapshots or an unexpected read error stop startup and preserve files. Checksums detect corruption, not malicious editing. Reset clears both recovery slots before reload succeeds, including when it overlaps an older write. Errors display a retry action and do not report a successful save. The in-memory mirror can contain progress newer than disk until a flush finishes; sudden termination during that window can lose the most recent input. Device testing must cover termination, low storage, large photo saves, backgrounding, import/reset, and OS upgrades. Cross-device synchronization is not implemented.

The native privacy manifest declares the Filesystem plugin's file timestamp API reason `C617.1`. The bundled development edition has no analytics, tracking, account service, advertising, payments, or network social connection. This is an implementation description, not a published privacy policy or completed App Store disclosure.

### Delivery reward confirmation

The store exposes a mutation checkpoint and `whenDurable()` acknowledgement containing only verified backend snapshot values. The generated game supplies `save.awaitConfirmedFresh()` through `confirmGameSave`; Cottonwood Post Run validates its exact receipt against this acknowledgement before closing the ride or announcing the reward. A failed write retains the completed delivery and permits retry without paying the same run again. Browser preview uses actual browser storage readback instead. Other reward consumers still need their own durable-confirmation integration; this is not a claim that every native economy write is atomic.

The focused store/controller checks exercise failed writes, held retries and a fresh-store reopen with the actual confirmation adapter. The generated offline bundle also completed one normal-input browser delivery and retained its single receipt after reload, with Social uninstalled. Those checks do not establish physical-device behavior.

## Exact runtime assets

`runtime-assets.json` includes the runtime asset tree, excluding authoring files and the listed unused art, plus explicit review-directory dependencies and the three pages the game links to. The approved white-western, bay-western, and bay-sporthorse native body GLBs remain byte-for-byte identical and are checked against pinned hashes. The motion files and rider remain the existing game assets. No model has been downloaded, replaced, or substituted for mobile packaging.

The staged bundle is 443.1 MiB in 1,178 files. It was 767.0 MiB in 1,316 files before unused art was left out. `excluded` in `runtime-assets.json` lists what is left out and why. A file belongs there only if no bundled code names it, no code builds its name from parts, and a tour of the game never requests it. `stage` stops if bundled code names a left-out file. That check cannot see a name built from parts, such as `'outfit-peasant-'+body+'.glb'`, so repeat the tour after adding an entry. The source tree itself is unchanged.

## Release gates

`release-status.json` is an evidence checklist, and `npm run release:check` fails while any gate remains false. It does not technically prevent someone from manually archiving or publishing through Xcode. Do not mark gates complete without evidence.

Current blockers include suitable rights for WildMesh CC BY-NC horse derivatives and the CC BY-NC/NoAI Black Dragon, an owned bundle identifier, final native icon/branding, published privacy/support information, age-rating answers, signing/developer-account setup, a validated release archive, and physical-device acceptance. The current icon is the game's own, enlarged from 512 to 1024 pixels; final artwork is still to be confirmed. A free listing alone does not establish that restricted assets are cleared for the planned distribution. Keep the current models for development; obtain suitable written rights or user approval for a specific replacement before release.

The app must retain its own Meadowlark name, artwork, UI expression, and world. Star Equestrian can inform quality goals and mechanics; this foundation does not authorize copying its branding or assets. Apple decides approval after reviewing the completed app.

If social features return, add a real moderation system, content filtering, reporting with human response, user blocking, support contact, and appropriate privacy disclosures before enabling them. If accounts or real-money digital goods are added, implement Apple's applicable account-deletion and purchase requirements before release.

Primary references: [Capacitor environment](https://capacitorjs.com/docs/getting-started/environment-setup), [Filesystem plugin](https://capacitorjs.com/docs/apis/filesystem), [WebKit import maps](https://webkit.org/blog/13966/webkit-features-in-safari-16-4/), [Apple submission requirements](https://developer.apple.com/news/upcoming-requirements/?id=02032026a), [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/), and [App privacy details](https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy).
