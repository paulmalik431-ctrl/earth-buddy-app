# Eco App - Climate Action & Ecoin Platform

A React-based mobile application that rewards users with Ecoins for taking climate-positive actions.

## 🚀 Quick Start

### Prerequisites
- Node.js 18 or higher
- Java 17 (JDK 17)
- Android Studio (for Android builds)
- Xcode 15+ (for iOS builds, macOS only)

### Local Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build web assets
npm run build
```

### Android Build

#### Local Build (Windows/Mac/Linux)

1. **Set up Java 17**
   - Windows: Install from Android Studio or Temurin
   - Mac: `brew install openjdk@17`
   - Linux: `sudo apt install openjdk-17-jdk`

2. **Configure Gradle**
   - Edit `android/gradle.properties`
   - Set `org.gradle.java.home` to your Java 17 path
   - Windows example: `C:\\Program Files\\Android\\Android Studio\\jbr`

3. **Sync Capacitor**
   ```bash
   npx cap sync android
   ```

4. **Build**
   ```bash
   cd android
   chmod +x gradlew
   ./gradlew clean
   ./gradlew :app:assembleDebug     # Debug APK
   ./gradlew :app:bundleRelease     # Release AAB
   ```

5. **Outputs**
   - Debug APK: `android/app/build/outputs/apk/debug/app-debug.apk`
   - Release AAB: `android/app/build/outputs/bundle/release/app-release.aab`

#### Android Studio Build

1. Open `android/` folder in Android Studio
2. Wait for Gradle sync to complete
3. Select "Build > Generate Signed Bundle / APK"
4. Choose "Android App Bundle" for Play Store
5. Select your keystore and build

### iOS Build (macOS only)

```bash
# Add iOS platform
npx cap add ios

# Sync Capacitor
npx cap sync ios

# Open in Xcode
npx cap open ios
```

Then build from Xcode:
1. Select "Any iOS Device" or your connected device
2. Product > Archive
3. Distribute App > App Store Connect

## 🏗️ Project Structure

```
eco-app/
├── android/                    # Android native project
│   ├── app/
│   │   ├── build.gradle       # App-level Gradle config
│   │   └── src/main/          # Android source files
│   ├── build.gradle           # Project-level Gradle
│   ├── gradle.properties      # Gradle properties
│   └── variables.gradle       # Dependency versions
├── src/                       # React source code
│   ├── components/           # UI components
│   ├── pages/               # App pages/screens
│   ├── hooks/               # Custom React hooks
│   ├── contexts/            # React contexts
│   └── integrations/        # Supabase integration
├── public/                   # Static assets
├── docs/                    # Documentation
├── store/                   # App store metadata
├── capacitor.config.ts      # Capacitor configuration
├── codemagic.yaml          # CI/CD configuration
└── package.json            # Node dependencies
```

## 🔧 Configuration

### App Identifiers
- **Package**: `com.ecoapp.app`
- **App Name**: Eco App
- **Version**: Managed via environment variables

### Build Variants

#### Android
- **Debug**: Unsigned, debuggable APK for testing
- **Release**: Signed, minified AAB for Play Store

#### API Levels
- **Min SDK**: 24 (Android 7.0)
- **Target SDK**: 35 (Android 15)
- **Compile SDK**: 35

### Signing

Place keystore at: `C:\\Users\\MISKEL GUYA\\eco-app-release.keystore`

Or set environment variables for CI:
- `CM_KEYSTORE_PATH`
- `CM_KEYSTORE_PASSWORD`
- `CM_KEY_ALIAS`
- `CM_KEY_PASSWORD`

## 📱 Features

- ✅ Ecoin mining system
- ✅ Climate action gigs
- ✅ Carbon footprint calculator
- ✅ Global leaderboards
- ✅ Referral rewards
- ✅ Multi-language support
- ✅ Dark/light themes
- ✅ Push notifications
- ✅ Offline support

## 🔐 Permissions

See `docs/permissions.md` for detailed permission justifications.

### Android
- INTERNET (required)
- ACCESS_NETWORK_STATE (required)
- POST_NOTIFICATIONS (optional, Android 13+)
- CAMERA (optional, for gig verification)
- ACCESS_FINE_LOCATION (optional, for location gigs)

### iOS
- Camera (for gig verification)
- Location When In Use (for location gigs)
- Photo Library (for image selection)

## 🚢 Deployment

### Codemagic CI/CD

Builds are automated via `codemagic.yaml`:

1. **Push to main branch** triggers build
2. **Web assets** are built via `npm run build`
3. **Capacitor sync** updates native code
4. **Gradle build** creates signed AAB/APK
5. **Artifacts** uploaded automatically
6. **Optional**: Auto-publish to Play Store internal track

### Manual Play Store Upload

1. Build release AAB: `./gradlew :app:bundleRelease`
2. Get AAB from: `android/app/build/outputs/bundle/release/`
3. Upload to Play Console
4. Fill in store listing from `store/android/` folder
5. Submit for review

## 🐛 Troubleshooting

### Gradle Build Fails

```bash
# Clear Gradle cache
cd android
./gradlew clean
rm -rf .gradle build app/build

# Sync again
cd ..
npx cap sync android
```

### Java Version Issues

Ensure Java 17 is active:
```bash
java -version  # Should show 17.x
```

Set JAVA_HOME:
```bash
# Windows
set JAVA_HOME=C:\Program Files\Android\Android Studio\jbr

# Mac/Linux
export JAVA_HOME=/usr/lib/jvm/temurin-17-jdk
```

### Android Studio Can't Find SDK

Create `android/local.properties`:
```
sdk.dir=/Users/YOUR_USERNAME/Library/Android/sdk  # Mac
sdk.dir=C\:\\Users\\YOUR_USERNAME\\AppData\\Local\\Android\\Sdk  # Windows
```

### Capacitor Sync Errors

```bash
# Remove and re-add platform
npx cap rm android
npx cap add android
npx cap sync android
```

## 📚 Tech Stack

- **Framework**: React 18 + TypeScript
- **Mobile**: Capacitor 7
- **Backend**: Supabase
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI
- **State**: React Query
- **Build**: Vite
- **CI/CD**: Codemagic

## 📄 License

Proprietary - All rights reserved

## 📧 Contact

- **Email**: guyamiskel@gmail.com
- **Issues**: Use GitHub Issues tab

---

Built with ❤️ for the planet 🌍

## Project info

**URL**: https://lovable.dev/projects/802ce783-4ba5-44bb-bab9-ca519d457c9f

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/802ce783-4ba5-44bb-bab9-ca519d457c9f) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## How can I deploy this project?

Simply open [Lovable](https://lovable.dev/projects/802ce783-4ba5-44bb-bab9-ca519d457c9f) and click on Share -> Publish.

## Can I connect a custom domain to my Lovable project?

Yes, you can!

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.lovable.dev/tips-tricks/custom-domain#step-by-step-guide)
