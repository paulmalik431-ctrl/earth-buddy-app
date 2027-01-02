// expo-notifications is used only for reminders scheduled on the phone.
// OneSignal must stay the app's only Firebase push receiver, so this removes
// expo-notifications' own FirebaseMessagingService from the merged manifest.
const { withAndroidManifest } = require('expo/config-plugins');

const SERVICE = 'expo.modules.notifications.service.ExpoFirebaseMessagingService';

module.exports = function withoutExpoFcmService(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    manifest.$['xmlns:tools'] = manifest.$['xmlns:tools'] || 'http://schemas.android.com/tools';
    const app = manifest.application[0];
    app.service = (app.service || []).filter((s) => s.$['android:name'] !== SERVICE);
    app.service.push({ $: { 'android:name': SERVICE, 'tools:node': 'remove' } });
    return cfg;
  });
};
