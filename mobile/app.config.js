const fs = require('fs');
const path = require('path');

/**
 * Extends app.json with values that only exist at build time.
 *
 * Android push (FCM) needs google-services.json from Firebase. It is not kept
 * in git: upload it once as an EAS "file" environment variable named
 * GOOGLE_SERVICES_JSON (eas env:create --name GOOGLE_SERVICES_JSON --type file ...),
 * and EAS hands the build its path here. For local builds, drop the file next
 * to this one. Without it the app still builds; pushes just won't arrive.
 */
module.exports = ({ config }) => {
  const local = path.join(__dirname, 'google-services.json');
  const googleServicesFile = process.env.GOOGLE_SERVICES_JSON || (fs.existsSync(local) ? './google-services.json' : undefined);

  return {
    ...config,
    android: {
      ...config.android,
      ...(googleServicesFile ? { googleServicesFile } : {}),
    },
  };
};
