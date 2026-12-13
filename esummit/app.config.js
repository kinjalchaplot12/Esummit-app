// Extends app.json. Expo loads .env before reading this file.
//
// Google Sign-In (no Firebase) needs the iOS client ID's reversed form as a URL
// scheme on iPhone, or the app crashes when the Google sheet opens. Android
// needs nothing here: it needs an Android OAuth client (package name + SHA-1)
// in the same Google Cloud project as the web client ID.
module.exports = ({ config }) => {
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  if (!iosClientId) return config;

  // 1234-abc.apps.googleusercontent.com → com.googleusercontent.apps.1234-abc
  const iosUrlScheme = `com.googleusercontent.apps.${iosClientId.replace(/\.apps\.googleusercontent\.com$/, '')}`;
  return {
    ...config,
    plugins: [...(config.plugins ?? []), ['@react-native-google-signin/google-signin', { iosUrlScheme }]],
  };
};
