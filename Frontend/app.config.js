const config = {
  name: "ASync",
  slug: "A_Sync",
  owner: "narendra78",
  version: process.env.APP_VERSION || "1.2.0",
  runtimeVersion: { policy: "appVersion" },
  orientation: "default",
  icon: "./assets/images/icon.png",
  scheme: "async",
  userInterfaceStyle: "automatic",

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
      backgroundColor: "#0C69FC",
      foregroundImage: "./assets/images/adaptive-icon.png",
      monochromeImage: "./assets/images/adaptive-icon.png" // for Android's themed icons
    },
    predictiveBackGestureEnabled: false,
    // F-Droid reads this number and the version above: raise both for every release.
    // EAS builds ignore it and use their own counter.
    versionCode: Number(process.env.APP_VERSION_CODE || 10200),
    package: "com.narendra.async",
    googleServicesFile: "./google-services.json",
    permissions: ["RECEIVE_BOOT_COMPLETED", "WAKE_LOCK"]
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
        // The app is always dark, so light and dark mode share one splash
        "image": "./assets/images/splash-logo.png",
        "imageWidth": 140,
        "resizeMode": "contain",
        "backgroundColor": "#08090B"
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

// The F-Droid build can't contain Google services or download its own updates
if (process.env.EXPO_PUBLIC_FDROID === "1") {
  delete config.android.googleServicesFile;
  delete config.runtimeVersion;
  delete config.updates;
  config.plugins = config.plugins.filter((p) => ![p].flat()[0].includes("google-signin"));
}

export default config;
