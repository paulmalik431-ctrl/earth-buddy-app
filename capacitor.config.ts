import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.802ce7834ba544bbbab9ca519d457c9f',
  appName: 'earth-buddy-app',
  webDir: 'dist',
  server: {
    url: 'https://802ce783-4ba5-44bb-bab9-ca519d457c9f.lovableproject.com?forceHideBadge=true',
    cleartext: true
  },
  plugins: {
    AdMob: {
      appId: '',
      testingDevices: ['YOUR_TESTING_DEVICE_ID'],
      initializeForTesting: true
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#00FF9C',
      sound: 'default'
    }
  }
};

export default config;