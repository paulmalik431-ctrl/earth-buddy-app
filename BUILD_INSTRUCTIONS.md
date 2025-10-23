# Eco App - Production Build Instructions

## Build Environment

### Prerequisites
- **Java**: OpenJDK 17
- **Gradle**: 8.13 (via wrapper)
- **Android Gradle Plugin**: 8.7.3
- **Kotlin**: 2.2.0
- **Node.js**: 18.x
- **Target SDK**: 35
- **Min SDK**: 24

### Environment Variables
```bash
JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64  # Linux/CI
ANDROID_SDK_ROOT=/opt/android-sdk              # CI only
GRADLE_OPTS="-Dorg.gradle.daemon=false -Dorg.gradle.jvmargs='-Xmx4g -Dfile.encoding=UTF-8'"
```

## Local Build Steps

### 1. Clean Previous Builds
```bash
# Remove old artifacts
rm -rf android/build android/app/build android/.gradle
cd android
./gradlew clean
cd ..
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Build Web Assets
```bash
npm run build
```

### 4. Sync Capacitor
```bash
npx cap sync android
```

### 5. Build Release Bundle
```bash
cd android
./gradlew :app:bundleRelease --stacktrace
```

### Output Location
- **AAB**: `android/app/build/outputs/bundle/release/app-release.aab`
- **APK**: `android/app/build/outputs/apk/release/app-release.apk`
- **ProGuard mapping**: `android/app/build/outputs/mapping/release/mapping.txt`

## Codemagic CI/CD

The project includes a `codemagic.yaml` configuration that:
1. Cleans workspace (removes .gradle, .idea, build folders)
2. Verifies Java 17 and Gradle 8.13 environment
3. Installs Node dependencies
4. Builds web assets
5. Syncs Capacitor
6. Builds signed AAB and APK
7. Emails artifacts to guyamiskel@gmail.com

### Signing Configuration
The keystore is configured via Codemagic environment:
- Variable name: `eco_app_keystore`
- Keystore details read from CI environment

## Play Store Upload

### Manual Upload Steps
1. Build completes successfully on Codemagic
2. Download `app-release.aab` from artifacts
3. Go to [Google Play Console](https://play.google.com/console)
4. Navigate to: **Eco App → Release → Production**
5. Click **Create new release**
6. Upload `app-release.aab`
7. Upload `mapping.txt` (for crash reporting)
8. Fill in release notes from `store/android/release-notes.txt`
9. Review and rollout

### First Release Checklist
- [ ] App title matches `store/android/title.txt`
- [ ] Short description matches `store/android/short-description.txt`
- [ ] Full description matches `store/android/full-description.txt`
- [ ] Screenshots uploaded
- [ ] Privacy policy URL added
- [ ] App icon and feature graphic uploaded
- [ ] All permissions justified in `docs/permissions.md`

## Troubleshooting

### Build Fails with "Invalid JAVA_HOME"
Ensure JAVA_HOME points to JDK 17:
```bash
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
java -version  # Should show openjdk 17
```

### Gradle Daemon Issues
Disable daemon for CI builds:
```bash
./gradlew --no-daemon clean bundleRelease
```

### Out of Memory
Increase heap size:
```bash
export GRADLE_OPTS="-Xmx4g -Dfile.encoding=UTF-8"
```

### Capacitor Sync Fails
```bash
npx cap sync android --force
```

### Workspace Cleanup
If builds keep failing, manually clean:
```bash
rm -rf .gradle .idea build android/build android/app/build android/.gradle
cd android && ./gradlew clean
```

## Project Structure

```
eco-app/
├── android/                     # Native Android project
│   ├── app/
│   │   ├── src/main/
│   │   │   ├── java/com/ecoapp/app/
│   │   │   │   └── MainActivity.java
│   │   │   ├── res/
│   │   │   └── AndroidManifest.xml
│   │   ├── build.gradle         # App module config
│   │   └── proguard-rules.pro
│   ├── build.gradle             # Root build config
│   ├── settings.gradle
│   ├── gradle.properties
│   └── variables.gradle
├── src/                         # React web app source
├── store/android/               # Play Store metadata
├── docs/permissions.md          # Permission justifications
├── codemagic.yaml              # CI/CD configuration
└── BUILD_INSTRUCTIONS.md       # This file
```

## Version Management

Versions are controlled by Codemagic build number:
- `versionCode`: `$CM_BUILD_NUMBER`
- `versionName`: `1.0.$CM_BUILD_NUMBER`

For local builds, these default to `1` and `1.0.0` respectively.

## Key Configuration Files

### gradle-wrapper.properties
```
distributionUrl=https\://services.gradle.org/distributions/gradle-8.13-bin.zip
```

### android/gradle.properties
```
org.gradle.jvmargs=-Xmx4g -Dfile.encoding=UTF-8
org.gradle.daemon=true
org.gradle.parallel=true
android.useAndroidX=true
android.enableJetifier=true
```

### android/build.gradle
- Android Gradle Plugin: 8.7.3
- Kotlin: 2.2.0
- Google Services: 4.4.2

### android/app/build.gradle
- Namespace: com.ecoapp.app
- Compile SDK: 35
- Target SDK: 35
- Min SDK: 24
- ViewBinding: enabled
- Minify (release): enabled
- Shrink resources (release): enabled

## Support

For issues, contact: guyamiskel@gmail.com
