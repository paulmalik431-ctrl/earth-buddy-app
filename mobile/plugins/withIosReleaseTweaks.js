// iOS release tidy-ups applied at prebuild:
// - drop the Sign in with Apple entitlement when that sign-in is off (nothing uses it)
// - keep the OneSignal notification extension iPhone-only, like the app
// - no App Groups: the App ID (set up in the Median era) doesn't have that capability,
//   and push works without it (only OneSignal badge counts use the shared group)
const fs = require('fs');
const path = require('path');
const { withEntitlementsPlist, withXcodeProject, withDangerousMod } = require('expo/config-plugins');

module.exports = function withIosReleaseTweaks(config) {
  config = withEntitlementsPlist(config, (c) => {
    if (process.env.EXPO_PUBLIC_AUTH_APPLE !== '1') {
      delete c.modResults['com.apple.developer.applesignin'];
    }
    delete c.modResults['com.apple.security.application-groups'];
    return c;
  });
  config = withDangerousMod(config, [
    'ios',
    (c) => {
      const dir = path.join(c.modRequest.platformProjectRoot, 'OneSignalNotificationServiceExtension');
      if (fs.existsSync(dir)) {
        for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.entitlements'))) {
          fs.writeFileSync(
            path.join(dir, f),
            '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n<dict/>\n</plist>\n',
          );
        }
      }
      return c;
    },
  ]);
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
