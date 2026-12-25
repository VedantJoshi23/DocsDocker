# Storage check

Shows on a real phone that Oritra's storage cannot be read without its key. It uses Oritra's own
storage code and release build, but installs as a separate app
(`io.github.vedantjoshi23.vault.check`) with made-up data, so a real vault is not touched.
No screen opens.

It writes a text and a 10 MB file, then checks that:

- both come back unchanged after closing and opening;
- a wrong key is refused, and harms nothing;
- a made-up driving licence goes from Android into the database and back, is drawn and is read,
  without leaving an unencrypted copy;
- a backup opens only with its 12 words, and brings the same document back into a second vault;
- the nearest hospital is found in the list of places;
- two vaults exchange their changes and end up the same, without a server, and a document deleted in
  one goes from the other and does not come back;
- a relative opens the letter with the keys to a vault and nobody else does, changes with a forged
  signature are refused, and nothing is left on the phone once sharing ends;
- a reminder appears on the right morning, once (`ReminderCheck.kt`);
- the phone's position arrives once it is allowed; it is not shown or kept (`HelpCheck.kt`);
- a route between two public places is worked out from the road data in the app (`RouteCheck.kt`);
- the map in the app is drawn, without a screen or the internet (`MapCheck.kt`);
- each made-up document in `phone-checks/samples` is read correctly (`DocumentCheck.kt`);
- a relative's code is still read after the picture was made smaller, squeezed, tilted or put into a
  larger photo (`CodeCheck.kt`);
- neither the text nor the key is in any file the app left on the phone. An unencrypted file is
  searched too, to show that the search works.

It does not cover the fingerprint or PIN, which need a person.

```sh
cd android
./gradlew :app:assembleRelease :app:assembleReleaseAndroidTest -PstorageCheck -PreactNativeArchitectures=arm64-v8a
adb install app/build/outputs/apk/release/app-release.apk
adb install app/build/outputs/apk/androidTest/release/app-release-androidTest.apk
adb shell am instrument -w io.github.vedantjoshi23.vault.check.test/androidx.test.runner.AndroidJUnitRunner
adb uninstall io.github.vedantjoshi23.vault.check.test
adb uninstall io.github.vedantjoshi23.vault.check
```

Build again without `-PstorageCheck` before installing Oritra itself: both builds use the same file name.
