# Colouring for iPhone and iPad

The colouring part of the site inside a small app. Swift and a web view, no libraries, no network.
The pages are copied from the repo at every build by `scripts/coloring-www.mjs`, so there is no second copy to keep up.

## Needs

- A Mac with Xcode (made with 27.3). The app runs on iOS 16 or later.
- Node.js, for the copy step. It is looked for on the PATH, in `/opt/homebrew/bin` and in `/usr/local/bin`.
  Anywhere else, add a build setting `NODE_BINARY` with its full path.

## Run it on your own iPhone or iPad

1. Open `apps/ios/Colouring.xcodeproj`.
2. Xcode, Settings, Accounts: add your Apple ID. A free one is enough for your own devices.
3. Target "Colouring", "Signing & Capabilities": choose your Team, and change the bundle identifier
   from `com.example.colouring` to one of your own (for example `yourname.colouring`).
4. Connect the phone with a cable and tap Trust. On the phone, switch on Settings, Privacy & Security, Developer Mode.
5. Choose the phone at the top of the Xcode window and press Run.
6. With a free account, first allow the app under Settings, General, VPN & Device Management.
   It stops opening after 7 days; press Run again to renew it.

Keep the bundle identifier once there are pictures on the device: a new one is a new app with an empty gallery.

## What the app does beyond the web page

| Page | App |
| --- | --- |
| Saves a picture (behind the grown-up gate) | Share sheet: Save Image, Save to Files, AirDrop and so on. Several pictures are offered together. |
| "Copies are safe, take them down" | Refused until the share sheet reports that the copies went somewhere. |
| Prints | The iOS print window. |
| Chooses a photo | The system picker, or the camera. |
| Vibrates | A light tap (iPhones only; iPads have no motor for it). |

Also: the screen stays on while painting, sound rests when the app is left and follows the silent switch,
the "Back to all the games" house is hidden, and only the app's own address (`colouring://app`) can be loaded.
Do not change that address: saved pictures and settings belong to it.

## Checks

    node --test apps/ios/tests/bridge.test.mjs

`tools/check.swift` runs the site handler and the bridge in a Mac web view (commands at the top of the file).
`tools/make-icon.swift` redraws the app icon from `images/icons/icon.svg`.

To compile without signing:

    xcodebuild -project apps/ios/Colouring.xcodeproj -scheme Colouring -destination 'generic/platform=iOS' CODE_SIGNING_ALLOWED=NO build

## Try on a real device before trusting it

So far the app has only been compiled, and the shared parts checked on a Mac. Please try:
painting with a finger and a pencil; turning the device; the notch and home bar areas; sound, speech and the silent switch;
leaving and returning; Save a copy and Save copies (also closing the share sheet without saving);
printing each kind of paper (iOS chooses the paper size itself); choosing and taking a photo; closing the app fully and finding the pictures again.

## For the App Store, from the owner

- A paid Apple Developer Program membership.
- Your own bundle identifier and Team, and an app name that is free on the store ("Colouring" alone is likely taken).
- A privacy policy web page and a support web page (both addresses are required). The app collects nothing;
  the privacy answers in App Store Connect are "Data Not Collected", matching `PrivacyInfo.xcprivacy`.
- Screenshots for iPhone and iPad, description, keywords, category, price and countries.
- The age rating questions, and a decision about the Kids category. That category has extra rules:
  check in particular that the grown-up gate covers saving, sharing, printing, photos and the camera.
- Proof that you hold the rights to the name, the artwork and the whale.
- Apple may refuse an app that is only a web site in a frame. This one works offline with saving, printing and photos,
  but approval is Apple's decision.
- Raise the version (`MARKETING_VERSION`) and build number for each upload, then Product, Archive, Distribute.
