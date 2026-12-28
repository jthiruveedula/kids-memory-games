# Colouring for Android

The colouring pages from `coloring/`, shipped inside an app with one screen: a web view. Plain Java,
no libraries, no Gradle. It has no internet permission; the only permission is vibration.

## Build

Needs Node, a JDK 17 and an Android SDK with `platforms;android-34` and `build-tools;34.0.0`.

    apps/android/build.sh            # writes apps/android/build/colouring-test.apk
    DEBUG=1 apps/android/build.sh    # the same, open to chrome://inspect
    node --test apps/android/bridge.test.js

`JAVA_HOME` and `ANDROID_HOME` default to the Homebrew paths. The version comes from
`coloring/index.html`. Rebuild after any change to the pages.

The script makes a test signing key, `build/test-key.jks`, on its first run. Git ignores it. If it is
lost, a new build will not install over the old one, and removing the old one removes its pictures.

## Install

The device needs Android 10 or later and Android System WebView 88 or later. With an older web view
the app opens on a page that asks for it to be updated. Some Android 10 and 11 devices that were
never updated are that old.

On the device, allow USB debugging, plug it in, then:

    adb install -r apps/android/build/colouring-test.apk

Or copy the file to the device and open it; Android asks to allow installs from that app.

## What the app adds to the site

- Pages are served from `https://appassets.androidplatform.net` out of the APK. Every other address
  gets nothing. Keep that address: saved pictures and settings belong to it.
- "Save a copy" writes to `Pictures/Colouring`, with no storage permission. If it cannot write, the
  page is not told it worked, so "take them down" stays off.
- "Print" opens Android's print window. A photo is chosen with Android's own picker.
- Back goes to the screen before, and leaves the app from the first one.
- Turning the device keeps the page and its paint. The screen stays on while painting.
- Sound stops when the app is put away. The button back to the games is hidden.
- Pictures are not backed up to the cloud. Removing the app removes them.
- Web views from version 88 up to 107 get a few stand-ins from `web/`. Older ones only get the
  "please update" page.

Not included: spoken lines. Android's web view has no speech, so the app has no voice.

## Before a Play Store release, from the owner

- A Play Console developer account (a one-time fee and identity checks).
- A final application id. `app.whalecolouring` is a placeholder and can never change once published.
- The newest target API level Play asks for. This builds against 34, which Play no longer accepts for
  new apps; install a newer platform and raise it in `build.sh`. From 35 the app draws under the system
  bars, so safe areas need checking again.
- An app bundle (`.aab`, made with `bundletool`) instead of the APK, signed with an upload key that is
  kept safe outside this repository.
- A privacy policy at a public address, the Data safety form (nothing is collected or sent), the
  content rating form, and the Families policy declarations, since children use it.
- Store listing: name, descriptions, 512 px icon, 1024 x 500 feature graphic, phone and tablet
  screenshots.
- A check on real phones and tablets: touch, pen, sound, printing, photo choosing, saving.
