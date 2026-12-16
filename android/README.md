# Venue Access on Android Studio

This directory is an Android Studio **launcher** for Venue Access. It opens the responsive web app in the device browser using [Android Custom Tabs](https://developer.chrome.com/docs/android/custom-tabs/overview), so Google sign-in happens in a supported browser instead of an embedded WebView. The website contains the actual dashboard, volunteer invitations, reports, and Hindsight checklist. The Android project does not contain its own backend, database, OAuth secrets, or offline version.

## First-time setup (Windows)

1. Install [Android Studio](https://developer.android.com/studio/install). In **Tools → SDK Manager**, install **Android SDK Platform 35** and **Android SDK Platform-Tools**. For an emulator, install **Android Emulator** and create a phone in **Device Manager** with a Google APIs or Google Play image. See [Run apps on the Android Emulator](https://developer.android.com/studio/run/emulator).
2. In Android Studio, choose **File → Open** and select this **android** folder, not the parent Next.js folder. Let Gradle sync. This project uses Android Gradle Plugin 8.9.2, Gradle 8.11.1, Java 17 source compatibility, SDK 35, and Android 8.0+ (API 26). Use Android Studio's bundled Gradle JDK if compatible, or select JDK 17+ in the Gradle settings.
3. Configure `venueAccessUrl` before building. For private testing, add a line to your local Gradle user properties, typically `%USERPROFILE%\.gradle\gradle.properties`, so it does not have to go into Git. Enter the **origin only**, no path, token, query, or fragment.

### Run the localhost demo on an emulator or USB-connected device

In the **parent VenueAccess project folder**, install and start Next.js. Use demo mode; no external credentials are required.

```powershell
npm ci
npm run dev
```

Keep the server running. Start one emulator or connect one Android device with USB debugging. Run the following from a terminal with Android SDK Platform-Tools on PATH:

```powershell
adb devices
adb reverse tcp:3000 tcp:3000
```

With more than one device connected, use `adb -s <serial> reverse tcp:3000 tcp:3000`.

In your local Gradle user properties add:

```properties
venueAccessUrl=http://localhost:3000/
```

Sync the project again, select the **debug** variant and the emulator/device, then click **Run**. Open the installed **Venue Access** launcher and tap **Open workspace**. The server remains bound to the PC's loopback address; ADB does the forwarding. Don't expose demo mode over a public URL. If the server picked a different port, change both the reverse command and the Gradle URL to match. If the Android browser reports a connection failure, check the server terminal and re-run `adb reverse`.

### Run a hosted, verified-account workspace

Configure the Next.js server on an HTTPS origin you control (see the root README), then set your local Gradle property to that HTTPS origin and rebuild. Sign in through your usual device browser and use the same Google account listed on the invitation. Configured production builds allow HTTPS only. A public URL isn't provided in this archive.

### Terminal build and installation

From **android**, with the Android SDK installed and a configured URL:

```powershell
.\gradlew.bat assembleDebug
adb install -r .\app\build\outputs\apk\debug\app-debug.apk
```

On macOS/Linux, use `./gradlew assembleDebug`. Do not reuse debug signatures for publication. To publish an Android release, arrange your own UI/device testing, app signing, verified HTTPS hosting, and distribution. This starter does not register Android App Links or claim Trusted Web Activity verification.

## Validation

The pure-Java destination validator has nine local checks. APK build, emulator tap-through, and Play Store distribution are separate checks. Do not put Google, Hindsight, Resend, or signing secrets into the Android project. The website still enforces its own authorization and verified-email rules.

Release verification for this archive: nine pure-Java URL checks passed and the manifest, drawable and values XML parsed. The build environment had no Android SDK and its Gradle download failed over the network, so no APK or emulator result is included.
