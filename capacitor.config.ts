import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ecoapp.app',
  appName: 'Eco App',
  webDir: 'dist',
  // Remove server config for production build
  plugins: {
    AdMob: {
      appId: 'ca-app-pub-8107506714333680~3605401536',
      testingDevices: [],
      initializeForTesting: false
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#00FF9C',
      sound: 'default'
    }
  }
};

export default config;