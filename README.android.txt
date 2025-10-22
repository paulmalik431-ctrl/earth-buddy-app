=================================================================
ECO APP - ANDROID RELEASE BUILD INSTRUCTIONS
=================================================================

App Configuration:
------------------
• App Name: Eco App
• Package ID: com.eco.app
• Version Name: 1.0.0
• Version Code: 1
• Target SDK: 34 (Android 14)
• Minimum SDK: 24 (Android 7.0)

AdMob Configuration:
-------------------
• App ID: ca-app-pub-8107506714333680~3605401536
• Banner Ad Unit: ca-app-pub-8107506714333680/5489659690
• Rewarded Ad Unit: ca-app-pub-8107506714333680/2899015757
• Interstitial Ad Unit: ca-app-pub-8107506714333680/5333607405

=================================================================
STEP 1: SETUP PROJECT
=================================================================

1. Export project to GitHub and clone locally:
   git clone <your-repo-url>
   cd <your-project>

2. Install dependencies:
   npm install

3. Build the web assets:
   npm run build

4. Add Android platform (if not already added):
   npx cap add android

5. Sync Capacitor configuration:
   npx cap sync android

=================================================================
STEP 2: CONFIGURE ANDROID PROJECT
=================================================================

1. Open the project in Android Studio:
   npx cap open android

2. Update android/app/build.gradle:
   
   android {
       namespace 'com.eco.app'
       compileSdkVersion 34
       
       defaultConfig {
           applicationId "com.eco.app"
           minSdkVersion 24
           targetSdkVersion 34
           versionCode 1
           versionName "1.0.0"
       }
       
       buildTypes {
           release {
               minifyEnabled true
               shrinkResources true
               proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
           }
       }
   }

3. Verify android/app/src/main/AndroidManifest.xml includes:
   
   <manifest xmlns:android="http://schemas.android.com/apk/res/android">
       
       <!-- Permissions -->
       <uses-permission android:name="android.permission.INTERNET" />
       <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
       <uses-permission android:name="com.google.android.gms.permission.AD_ID" />
       
       <application
           android:label="Eco App"
           android:icon="@mipmap/ic_launcher"
           android:theme="@style/AppTheme"
           android:usesCleartextTraffic="false">
           
           <!-- AdMob App ID -->
           <meta-data
               android:name="com.google.android.gms.ads.APPLICATION_ID"
               android:value="ca-app-pub-8107506714333680~3605401536"/>
           
           <activity ... >
               ...
           </activity>
       </application>
   </manifest>

=================================================================
STEP 3: GENERATE SIGNING KEY
=================================================================

1. Generate a keystore file (do this ONCE and keep it safe!):
   
   keytool -genkey -v -keystore eco-app-release.keystore \
   -alias eco-app -keyalg RSA -keysize 2048 -validity 10000

2. Enter details when prompted:
   • Password: [Create a strong password - SAVE THIS!]
   • Name, Organization, etc.

3. Store keystore file and credentials securely!
   ⚠️ WARNING: If you lose the keystore, you cannot update your app!

=================================================================
STEP 4: CONFIGURE SIGNING
=================================================================

1. Create android/keystore.properties:
   
   storePassword=YOUR_KEYSTORE_PASSWORD
   keyPassword=YOUR_KEY_PASSWORD
   keyAlias=eco-app
   storeFile=../eco-app-release.keystore

2. Update android/app/build.gradle to include signing config:
   
   android {
       ...
       signingConfigs {
           release {
               def keystorePropertiesFile = rootProject.file("keystore.properties")
               def keystoreProperties = new Properties()
               keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
               
               storeFile file(keystoreProperties['storeFile'])
               storePassword keystoreProperties['storePassword']
               keyAlias keystoreProperties['keyAlias']
               keyPassword keystoreProperties['keyPassword']
           }
       }
       
       buildTypes {
           release {
               signingConfig signingConfigs.release
               minifyEnabled true
               shrinkResources true
               proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
           }
       }
   }

3. Add to android/.gitignore:
   keystore.properties
   *.keystore

=================================================================
STEP 5: BUILD RELEASE APK/AAB
=================================================================

1. Clean the project:
   cd android
   ./gradlew clean

2. Build release AAB (for Google Play):
   ./gradlew bundleRelease
   
   Output: android/app/build/outputs/bundle/release/app-release.aab

3. Build release APK (for testing):
   ./gradlew assembleRelease
   
   Output: android/app/build/outputs/apk/release/app-release.apk

=================================================================
STEP 6: TEST THE RELEASE BUILD
=================================================================

1. Install APK on test device:
   adb install android/app/build/outputs/apk/release/app-release.apk

2. Test checklist:
   ✓ App launches without crashes
   ✓ Dark theme displays correctly
   ✓ All navigation works
   ✓ AdMob ads display (Banner, Rewarded, Interstitial)
   ✓ Mining functionality works
   ✓ Wallet transactions work
   ✓ No console errors

=================================================================
STEP 7: PREPARE FOR GOOGLE PLAY
=================================================================

1. Required assets:
   • App icon (512x512 PNG)
   • Feature graphic (1024x500 PNG)
   • Screenshots (phone + tablet, at least 2 each)
   • Privacy policy URL
   • App description and title

2. Create Google Play Console account:
   https://play.google.com/console

3. Create new application:
   • Enter app name: "Eco App"
   • Select default language
   • Choose app or game type

4. Upload AAB file:
   • Go to Release > Production
   • Create new release
   • Upload app-release.aab
   • Fill out release notes

5. Complete store listing:
   • App details
   • Graphics
   • Categorization
   • Contact details
   • Privacy policy

6. Content rating questionnaire

7. Submit for review!

=================================================================
IMPORTANT NOTES
=================================================================

⚠️ BEFORE PRODUCTION:
• Remove or comment out the server.url in capacitor.config.ts
• Test on multiple devices and screen sizes
• Verify all AdMob ads work in production mode
• Test with actual AdMob ads (not test ads)
• Ensure all API endpoints use HTTPS
• Test all payment/withdrawal flows thoroughly

⚠️ SECURITY:
• Never commit keystore.properties or .keystore files to Git
• Store keystore backup in secure location (password manager, encrypted drive)
• Use environment variables for sensitive API keys in edge functions

⚠️ AdMob COMPLIANCE:
• Ensure ads don't cover navigation or critical UI
• Follow AdMob policy guidelines
• Don't encourage accidental clicks
• Implement proper ad frequency limits

=================================================================
TROUBLESHOOTING
=================================================================

Build fails:
• Run ./gradlew clean
• Update Android Studio and Gradle
• Check capacitor.config.ts is correct
• Run npx cap sync android again

Ads not showing:
• Verify AdMob account is active
• Check app is approved in AdMob
• Wait 24-48 hours for new apps
• Test with test device IDs first

App crashes:
• Check Android Studio Logcat
• Verify all native permissions
• Test on different Android versions

=================================================================
SUPPORT & RESOURCES
=================================================================

• Capacitor Docs: https://capacitorjs.com/docs
• AdMob Policy: https://support.google.com/admob/answer/6128543
• Google Play Console: https://support.google.com/googleplay/android-developer
• Lovable Docs: https://docs.lovable.dev

=================================================================
