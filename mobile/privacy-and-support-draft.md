# Privacy page and support page: drafts

**Not published, and not legal advice.** Apple asks for two real web pages: a privacy policy and a support page with a way to reach a grown-up. These are first texts for the offline app edition made by `npm run stage`. An adult has to check them (children play this game, so the rules for children's data count), fill in the marked places, and put them online. The privacy text must also open from inside the app.

They stay true only while the app has no accounts, no chat, no purchases, no advertising and no measuring of players. If any of that comes in, they have to be written again **before** the update goes out.

## Privacy page

> # Privacy at Meadowlark Ranch
>
> *Last changed: [DATE]*
>
> **The short version: we don't collect anything about you.**
>
> **What the game keeps.** Your ranch, your horses, the names you give them, your photos from the photo journal and your settings are saved on your own device. We can't see them, and they are not sent to us or to anyone else.
>
> **If your device makes backups**, for example with iCloud, your ranch may be part of that backup. That is between you and Apple.
>
> **What the game does not do.** It has no accounts, no chat, no advertising, and no counting or tracking of players. It does not ask for your name, your age, your place, your contacts, your camera or your microphone.
>
> **Save codes.** In Settings you can copy your ranch as a code, to take it to another device. The code holds your ranch and the names in it. You decide who gets it.
>
> **How to delete everything.** Use the reset in Settings, or delete the app. Then the ranch is gone from this device, and there is nothing left with us, because there never was anything.
>
> **Children.** The game is made so that a child can play it without giving away anything about themselves. If you write to us, please let a grown-up do it.
>
> **Questions?** Write to [SUPPORT ADDRESS].
>
> [NAME AND ADDRESS OF THE PUBLISHER]

## Support page

> # Help with Meadowlark Ranch
>
> **The game stops or won't start.** Close other apps, restart the device, and start again. In Settings, choose the lower picture quality.
>
> **My ranch is gone.** The ranch lives on the device it was made on. On a new device, bring it over with the save code from Settings on the old one.
>
> **A horse doesn't look right, or something is stuck.** Tell us which horse, where you were and what you did just before. A picture helps.
>
> **Write to us:** [SUPPORT ADDRESS]. Please ask a grown-up to write if you are under [AGE].

## Before publishing: check each sentence on a real phone

- [ ] In flight mode the game starts, plays and saves.
- [ ] A recording of the network shows no request to any server while playing.
- [ ] The reset in Settings removes everything, and the save code brings a ranch to a second device.
- [ ] iOS never asks for camera, microphone, contacts, place or tracking. (Today `Info.plist` holds no such text.)
- [ ] `ios/App/App/PrivacyInfo.xcprivacy` still says the same as this page: no tracking, nothing collected.
