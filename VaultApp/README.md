# Oritra

An app for Android and iPhone that keeps a family's documents on the phone, encrypted, and reads out what matters
in an emergency. Everything on the screen can be reached by its number or its name, by touch,
keypad or voice.

It needs Android 8 or iOS 16.4, or newer, and works without the internet; only keeping several phones
the same and sharing with relatives need it. The iPhone version has been tried on a simulator only.
The earlier demo is under the git tag `demo-v1`. The app was called Vault until version 1.1, and its
folders, its app id and the signing key still carry that name: changing them would cut off the phones
that have it.

## Where things are

| Folder                                                 | What it holds                                                                       |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| `src/lock`, `src/screens/lock`                         | The key, the phone's fingerprint or PIN, the closed vault                           |
| `src/storage`                                          | The encrypted database, its versions, backup and the 12 words                       |
| `src/sync`, `server`                                   | Keeping a person's phones the same through Supabase, see [server](server/README.md) |
| `src/family`                                           | Letting relatives see a vault, and the nominee                                      |
| `src/vault`                                            | The screens of the open vault                                                       |
| `src/emergency`                                        | The emergency screen, which also works while the vault is closed                    |
| `src/map`                                              | Offline map, places, routes and spoken directions                                   |
| `src/number-access`                                    | Numbers, keypad and voice, as a module of its own                                   |
| `src/native`, `android/app/src/main/java/com/vaultapp` | The Android side                                                                    |
| `src/native`, `ios/VaultApp/Native`                    | The iPhone side, with the same rules and made-up samples as the Android side        |
| `storage-check`                                        | Checks that run on a real phone, with made-up data                                  |
| `scripts/map`                                          | Builds the map files                                                                |

In `src/storage/storage.ts`, never change a database version that has been on somebody's phone.
Add a new one.

## Build

Node 22.13 or newer, JDK 21 and the Android SDK are needed. The map files are not in the
repository: make them once, as described in [scripts/map](scripts/map/README.md).

```sh
npm ci
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
adb install -r app/build/outputs/apk/release/app-release.apk
```

### Your own signing key

Android takes an update only if it is signed with the same key as the app on the phone. Until you
make a key of your own, Oritra is signed with one that everybody has, so do not keep real documents
in it. Make the key once:

```sh
sh scripts/make-signing-key.sh
```

It goes into the folder `Vault signing key` in your home folder, and every later build uses it.
Copy that folder to two safe places. If it is lost, no phone can ever update Oritra again.

A phone that has Oritra with the old key must remove it first, **which erases the vault on that
phone**. Before that, save a backup in Oritra, and bring it back on another phone to be sure that it
opens.

### iPhone

Xcode and CocoaPods are needed, and the same map files. `server.properties` is used here too.

```sh
npm ci
cd ios && pod install
open VaultApp.xcworkspace
```

Choose your own team under **Signing & Capabilities**, connect the iPhone and press **Run**. With a
free Apple account the app stops opening after 7 days and has to be installed again; the vault stays.

## Check

```sh
npx tsc --noEmit
npx eslint .
npx jest
cd android && ./gradlew :app:testReleaseUnitTest
cd ios && xcodebuild test -workspace VaultApp.xcworkspace -scheme VaultTests -destination 'name=iPhone 16'
```

The last one runs on a simulator only, as it reads the samples from the project's folder.

[storage-check](storage-check/README.md) checks encryption, documents, backup, reminders, position,
routes and the map on a real phone. The fingerprint, calls, messages, voice and the look of the screens
need a person.
