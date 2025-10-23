# Earth Buddy Android Build Instructions

## Prerequisites
- **Java 17** (Android Studio JBR or OpenJDK)
- **Android Studio** (latest stable version)
- **Keystore file**: `eco-app-release.keystore` in `C:\Users\MISKEL GUYA\` (Windows) or project root

## Build Configuration Summary

### ✅ Gradle & Dependencies
- **Gradle**: 8.9
- **Android Gradle Plugin**: 8.5.2
- **Kotlin**: 1.9.25
- **Java**: 17 (auto-detected or set in `gradle.properties`)
- **Compile SDK**: 34
- **Target SDK**: 34
- **Min SDK**: 24

### ✅ Signing Configuration
The build automatically detects keystore in this order:
1. `keystore.properties` file (if exists)
2. Codemagic environment variables (CI/CD)
3. Windows absolute path: `C:\Users\MISKEL GUYA\eco-app-release.keystore`
4. Project relative path: `android/app/eco-app-release.keystore`

**Keystore Details:**
- **Alias**: eco-app
- **Passwords**: Mrg2002030

### ✅ Build Outputs
- **AAB**: `android/app/build/outputs/bundle/release/app-release.aab`
- **APK**: `android/app/build/outputs/apk/release/app-release.apk`

---

## Local Build (Windows/Android Studio)

### Option 1: Android Studio GUI
1. Open Android Studio
2. Open project from: `[project-root]/android`
3. Wait for Gradle sync to complete
4. Click **Build** → **Generate Signed Bundle / APK**
5. Select **Android App Bundle**
6. Use existing keystore or let it auto-detect from config
7. Build artifacts will be in `android/app/build/outputs/`

### Option 2: Command Line
```bash
# Clean previous builds
cd android
gradlew clean

# Build signed AAB
gradlew bundleRelease

# Build signed APK
gradlew assembleRelease

# Build both
gradlew bundleRelease assembleRelease
```

**Outputs:**
- `android/app/build/outputs/bundle/release/app-release.aab`
- `android/app/build/outputs/apk/release/app-release.apk`

---

## Codemagic Build (CI/CD)

The `codemagic.yaml` workflow automatically:
1. Installs dependencies (`npm install`)
2. Builds web assets (`npm run build`)
3. Syncs Capacitor (`npx cap sync android`)
4. Builds signed AAB and APK (`./gradlew bundleRelease assembleRelease`)
5. Uploads artifacts to Codemagic dashboard

**Required Codemagic Setup:**
- Upload keystore in Codemagic with reference name: `eco_app_keystore`
- Environment variables will be automatically injected

---

## Troubleshooting

### Java Version Issues (Windows)
If Gradle can't find Java 17, uncomment and set in `android/gradle.properties`:
```properties
org.gradle.java.home=C:\\Program Files\\Android\\Android Studio\\jbr
```

### Keystore Not Found
Create `android/keystore.properties` from `android/keystore.properties.example`:
```properties
storeFile=C:\\Users\\MISKEL GUYA\\eco-app-release.keystore
storePassword=Mrg2002030
keyAlias=eco-app
keyPassword=Mrg2002030
```

### Gradle Sync Failed
```bash
cd android
gradlew --stop
gradlew clean
```

### AdMob Issues
Ensure `google-services.json` is in `android/app/` (optional, app works without it)

---

## Verification Checklist

- [ ] Java 17 detected by Gradle
- [ ] Keystore file accessible at configured path
- [ ] `gradlew bundleRelease` completes without errors
- [ ] `app-release.aab` generated in `android/app/build/outputs/bundle/release/`
- [ ] `app-release.apk` generated in `android/app/build/outputs/apk/release/`
- [ ] AAB file is signed (check with: `jarsigner -verify -verbose app-release.aab`)

---

## Play Store Deployment

1. Open [Google Play Console](https://play.google.com/console)
2. Create or select your app
3. Go to **Release** → **Production** → **Create new release**
4. Upload `app-release.aab`
5. Fill in release notes
6. Review and publish

**Note**: First upload requires manual app creation and configuration in Play Console.
