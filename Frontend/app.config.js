export default {
  name: "ASync",
  slug: "A_Sync",
  owner: "narendra78",
  version: process.env.APP_VERSION || "1.0.0",
  runtimeVersion: { policy: "appVersion" },
  orientation: "default",
  icon: "./assets/images/icon.png",
  scheme: "async",
  userInterfaceStyle: "automatic",
  newArchEnabled: true,

  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.narendra.async.ios",
    googleServicesFile: "./GoogleService-Info.plist",
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      UIBackgroundModes: ["fetch", "remote-notification"],
      BGTaskSchedulerPermittedIdentifiers: ["com.narendra.async.bg-sync"]
    }
  },

  android: {
    adaptiveIcon: {
      backgroundColor: "#E6F4FE",
      foregroundImage: "./assets/images/adaptive-icon.png"
    },
    predictiveBackGestureEnabled: false,
    versionCode: process.env.APP_VERSION_CODE ? Number(process.env.APP_VERSION_CODE) : 1,
    package: "com.narendra.async",
    googleServicesFile: "./google-services.json",
    permissions: ["RECEIVE_BOOT_COMPLETED", "WAKE_LOCK"],
    useNextNotificationsApi: true
  },

  web: {
    output: "static",
    favicon: "./assets/images/favicon.png"
  },

  updates: {
    url: "https://u.expo.dev/b3509111-0a7b-477c-8027-881177af28de"
  },

  plugins: [
    "expo-asset",
    "expo-router",
    [
      "expo-splash-screen",
      {
        "image": "./assets/images/splash-icon-light.png",
        "imageWidth": 200,
        "resizeMode": "contain",
        "backgroundColor": "#ffffff",
        "dark": {
          "image": "./assets/images/splash-icon-dark.png",
          "backgroundColor": "#000000"
        }
      }
    ],
    [
      "expo-notifications",
      {
        "color": "#ffffff",
        "defaultChannel": "default",
        "enableBackgroundRemoteNotifications": false
      }
    ],
    "expo-web-browser",
    "expo-secure-store",
    [
      "@react-native-google-signin/google-signin",
    ],
    [
      "expo-build-properties",
      {
        "android": {
          "ndkVersion": "27.1.12297006",
          "usesCleartextTraffic": false
        },
        "ios": {
          "useFrameworks": "static"
        }
      }
    ]
  ],

  experiments: {
    typedRoutes: true,
    reactCompiler: true
  },

  extra: {
    router: {},
    googleWebClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    eas: {
      projectId: "b3509111-0a7b-477c-8027-881177af28de"
    }
  }
};