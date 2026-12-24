# Vault

An Android app that keeps a family's documents on the phone, encrypted, and reads out what matters
in an emergency. Everything on the screen can be reached by its number or its name, by touch,
keypad or voice.

It needs Android 8 or newer and works without the internet; only keeping several phones the
same and sharing with relatives need it. The `ios` folder is from the earlier
demo and does not build the current app. The demo itself is under the git tag `demo-v1`.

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

## Check

```sh
npx tsc --noEmit
npx eslint .
npx jest
cd android && ./gradlew :app:testReleaseUnitTest
```

[storage-check](storage-check/README.md) checks encryption, documents, backup, reminders, position,
routes and the map on a real phone. The fingerprint, calls, messages, voice and the look of the screens
need a person.
