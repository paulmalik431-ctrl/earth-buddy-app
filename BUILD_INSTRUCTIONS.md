# Eco App - Build Instructions for Play Store Release

## ✅ What Has Been Done

### 1. Project Cleanup
- ✅ Removed duplicate `earth-buddy-app-main/` directory
- ✅ Cleaned up old configuration files
- ✅ Updated package name from `com.eco.app` to `com.ecoapp.app`

### 2. Gradle Configuration
- ✅ Updated to Gradle 8.13
- ✅ Updated to Android Gradle Plugin 8.7.3
- ✅ Updated to Kotlin 2.2.0
- ✅ Set compileSdk, targetSdk to 35
- ✅ Configured Java 17 paths for Windows and CI
- ✅ Updated all dependency versions

### 3. Build Configuration
- ✅ Configured release signing with your keystore
- ✅ Enabled ProGuard minification and resource shrinking
- ✅ Set up version code/name from environment variables
- ✅ Created proper AAB/APK build tasks

### 4. CI/CD Setup
- ✅ Created production-ready `codemagic.yaml`
- ✅ Configured for automatic Play Store deployment
- ✅ Added debug build workflow
- ✅ Set up proper artifact collection

### 5. Documentation
- ✅ Created comprehensive README.md
- ✅ Created permissions documentation for store review
- ✅ Created store metadata templates
- ✅ Added troubleshooting guides

## 🚀 Next Steps - Local Build

### Step 1: Verify Java 17
```bash
java -version
```
Should show: `openjdk version "17.x.x"`

If not, install Java 17:
- **Windows**: Comes with Android Studio at `C:\Program Files\Android\Android Studio\jbr`
- **Mac**: `brew install openjdk@17`
- **Linux**: `sudo apt install openjdk-17-jdk`

### Step 2: Set JAVA_HOME (if needed)
**Windows (Command Prompt):**
```cmd
set JAVA_HOME=C:\Program Files\Android\Android Studio\jbr
```

**Windows (PowerShell):**
```powershell
$env:JAVA_HOME="C:\Program Files\Android\Android Studio\jbr"
```

**Mac/Linux:**
```bash
export JAVA_HOME=/Library/Java/JavaVirtualMachines/temurin-17.jdk/Contents/Home
```

### Step 3: Install Dependencies
```bash
npm install
```

### Step 4: Build Web Assets
```bash
npm run build
```

### Step 5: Sync Capacitor
```bash
npx cap sync android
```

### Step 6: Verify Keystore
Ensure your keystore exists at:
```
C:\Users\MISKEL GUYA\eco-app-release.keystore
```

Details:
- **Alias**: eco-app
- **Password**: Mrg2002030

### Step 7: Build Release AAB
```bash
cd android
gradlew clean
gradlew :app:bundleRelease
```

Or build both AAB and APK:
```bash
gradlew clean bundleRelease assembleRelease
```

### Step 8: Find Your Outputs
- **AAB** (for Play Store): `android/app/build/outputs/bundle/release/app-release.aab`
- **APK** (for testing): `android/app/build/outputs/apk/release/app-release.apk`
- **ProGuard mapping**: `android/app/build/outputs/mapping/release/mapping.txt`

## 🏗️ Using Android Studio (Alternative)

1. Open `android/` folder in Android Studio
2. Wait for Gradle sync to complete
3. Go to **Build > Generate Signed Bundle / APK**
4. Select **Android App Bundle**
5. Choose your keystore file
6. Enter alias and passwords
7. Select **release** build variant
8. Click **Finish**

The AAB will be at: `android/app/build/outputs/bundle/release/app-release.aab`

## 📤 Upload to Play Store

### First Time Setup
1. Go to [Google Play Console](https://play.google.com/console)
2. Create new app if not exists
3. Fill in store listing from `store/android/` templates:
   - App title
   - Short description
   - Full description
   - Screenshots
   - Feature graphic

### Upload Release
1. Go to **Production** > **Create new release**
2. Upload `app-release.aab`
3. Add release notes from `store/android/release-notes.txt`
4. Review and rollout

### Upload Mapping File (Important!)
1. In the same release, upload `mapping.txt`
2. This allows crash reports to be deobfuscated

## 🤖 Automated Builds via Codemagic

### Setup
1. Connect repository to Codemagic
2. Add Android signing keystore as **eco_app_keystore**
3. Set environment variables (optional):
   - `GCLOUD_SERVICE_ACCOUNT_JSON` (for auto-publish)

### Workflow
- **Push to main** → Triggers release build
- **Artifacts** automatically uploaded
- **Optional**: Auto-deploy to Play Store internal track

## 🧪 Testing Before Release

### Build Debug APK
```bash
cd android
gradlew :app:assembleDebug
```

Install on device:
```bash
adb install app/build/outputs/apk/debug/app-debug.apk
```

### Test Release AAB Locally
Use [bundletool](https://github.com/google/bundletool):
```bash
# Generate APKs from AAB
bundletool build-apks --bundle=app-release.aab --output=app-release.apks --mode=universal

# Extract and install
unzip app-release.apks -d apks
adb install apks/universal.apk
```

## 🐛 Troubleshooting

### "Could not find or load main class org.gradle.wrapper.GradleWrapperMain"
```bash
cd android
gradlew wrapper --gradle-version 8.13
```

### "Gradle sync failed: Could not find com.android.tools.build:gradle:8.7.3"
Update Android Studio to latest version (Koala or later)

### "Keystore not found"
- Check path in `android/app/build.gradle` line 44
- Verify keystore file exists
- Try absolute path instead of relative

### "JAVA_HOME is not set"
Edit `android/gradle.properties` and set:
```
org.gradle.java.home=C:\\Program Files\\Android\\Android Studio\\jbr
```

### Build succeeds but crashes on device
1. Check `logcat` for errors
2. Ensure ProGuard rules are correct in `android/app/proguard-rules.pro`
3. Test with debug build first

## 📝 Checklist Before Play Store Submission

- [ ] App builds successfully with `bundleRelease`
- [ ] AAB file is under 150MB
- [ ] App runs on Android 7.0 (API 24) and higher
- [ ] All screens tested on multiple device sizes
- [ ] Privacy policy link added to Play Console
- [ ] Permissions explained in store listing
- [ ] Screenshots uploaded (phone and tablet)
- [ ] Feature graphic created
- [ ] Store listing in all required languages
- [ ] Target audience set correctly (13+)
- [ ] Content rating questionnaire completed
- [ ] Mapping file uploaded for crash reporting

## 🎉 You're Ready!

Your Android project is now fully configured for:
- ✅ Local builds in Android Studio
- ✅ Command-line release builds
- ✅ Automated CI/CD via Codemagic
- ✅ Play Store deployment

**Current Configuration:**
- **Package**: com.ecoapp.app
- **Compile SDK**: 35 (Android 15)
- **Min SDK**: 24 (Android 7.0)
- **Target SDK**: 35
- **Gradle**: 8.13
- **AGP**: 8.7.3
- **Kotlin**: 2.2.0
- **Java**: 17

Build command:
```bash
cd android && gradlew clean bundleRelease
```

Output:
```
android/app/build/outputs/bundle/release/app-release.aab
```

Good luck with your Play Store launch! 🚀🌍
