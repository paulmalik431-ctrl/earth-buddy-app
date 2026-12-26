// iOS release tidy-ups applied at prebuild:
// - drop the Sign in with Apple entitlement when that sign-in is off (nothing uses it)
// - keep the OneSignal notification extension iPhone-only, like the app
const { withEntitlementsPlist, withXcodeProject } = require('expo/config-plugins');

module.exports = function withIosReleaseTweaks(config) {
  config = withEntitlementsPlist(config, (c) => {
    if (process.env.EXPO_PUBLIC_AUTH_APPLE !== '1') {
      delete c.modResults['com.apple.developer.applesignin'];
    }
    return c;
  });
  config = withXcodeProject(config, (c) => {
    const configs = c.modResults.pbxXCBuildConfigurationSection();
    for (const key of Object.keys(configs)) {
      const s = configs[key] && configs[key].buildSettings;
      if (s && s.TARGETED_DEVICE_FAMILY) s.TARGETED_DEVICE_FAMILY = '"1"';
    }
    return c;
  });
  return config;
};
