# Lumina Cards for Android

A small native Android app that opens the hosted Lumina Cards React app in a secure WebView.

**Hosted URL:** https://aiexploregroup-source.github.io/lumina-cards/

## Build

### Android Studio

1. Open the `android/` folder in Android Studio (Ladybug or newer).
2. Let Gradle sync, then choose a device or emulator.
3. Click **Run**.

### Command line

```bash
cd android
gradle assembleDebug
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

Every push to `main` also builds the APK in GitHub Actions; download it from the **Android APK** workflow run artifacts.

## Behavior

- Loads only the hosted Lumina origin inside the WebView.
- External links open in the device browser instead of replacing the app.
- HTTPS `aiexploregroup-source.github.io/lumina-cards/...` links open in the app when it is installed.
- Back button navigates WebView history before exiting.
- DOM storage is enabled, so hosted builds save cards in the app's browser storage. Use **Import / Export** in the app for portable backups.
- The Android file picker works for Markdown bundles, CSV/ZIP imports and JSON backups, including [`amines.json`](../public/amines.json).

## Change the URL

Edit `HOME_URL` and `HOST` / `PATH_PREFIX` in `app/src/main/java/com/aiexploregroup/luminacards/MainActivity.java`, and update the intent-filter in `app/src/main/AndroidManifest.xml`.
