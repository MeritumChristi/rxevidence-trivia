# RxEvidence Trivia — Firebase & Android Setup Guide

## 1. Connect Firebase (Auth + Firestore Cloud Sync)

1. Open [Firebase Console](https://console.firebase.google.com/) and create (or select) a project.
2. **Enable Authentication:**
   - Go to **Build → Authentication → Sign-in method** and enable:
     - **Google**
     - **Email/Password**
     - **Anonymous** (optional, for instant Guest cloud backup)
   - Under **Authentication → Settings → Authorized domains**, add `meritumchristi.github.io` (and `localhost`).
3. **Create Firestore Database & Deploy Rules:**
   - Go to **Build → Firestore Database → Create database** (Production mode).
   - Copy the contents of [`firestore.rules`](./firestore.rules) into the **Firestore Rules** tab and click **Publish** (or run `firebase deploy --only firestore:rules`).
4. **Connect Your Web Config (2 easy ways):**
   - **Instant (no rebuild):** Open RxEvidence Trivia → **Settings → Firebase Cloud Sync → Configure Firebase Project**, paste the `firebaseConfig` object from Firebase Console (**Project Settings → Your Apps → Web App**), and click **Save & Connect**.
   - **Built-in default (for all web & Android users):** Paste your config object into [`firebase-config.js`](./firebase-config.js), commit, and run `npm run cap:sync`.
5. **Native Android Firebase (Optional):**
   - In Firebase Console, add an Android app with package name **`com.rxevidence.trivia`**.
   - Download `google-services.json` and place it at `android/app/google-services.json` (git-ignored automatically; `android/app/build.gradle` auto-detects and applies the Google Services plugin whenever the file is present).

---

## 2. Build & Install the Android App

### Quick Local Build Commands
```bash
npm install
npm run android:apk   # Outputs android/app/build/outputs/apk/debug/app-debug.apk
npm run android:aab   # Outputs android/app/build/outputs/bundle/release/app-release.aab
```

### Install APK on Your Android Phone
- Download `rxevidence-trivia-android-debug-apk` from **GitHub Actions → Build Android APK** (or copy `app-debug.apk` via USB / `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`).
- On your phone, allow **Install unknown apps** for your file manager/browser if prompted.

### Publish to Google Play Console (Signed Release AAB)
1. Generate an upload keystore once (keep it private, never commit):
   ```bash
   keytool -genkey -v -keystore rxevidence-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias rxevidence
   ```
2. Open `android/` in **Android Studio → Build → Generate Signed App Bundle / APK → Android App Bundle (`.aab`)** using your keystore.
3. Upload the signed `.aab` (targets **Android API 35**, `minSdk 24`, application ID `com.rxevidence.trivia`) to Google Play Console.
