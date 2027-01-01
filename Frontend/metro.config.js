const { getDefaultConfig } = require("expo/metro-config");

const { withNativeWind } = require("nativewind/metro");


const config = getDefaultConfig(__dirname);

// Ensure web platform resolves .web.tsx before .tsx
config.resolver.sourceExts = [...(config.resolver.sourceExts || []), "web.ts", "web.tsx"];

if (process.env.EXPO_PUBLIC_FDROID === "1") {
  config.resolver.resolveRequest = (context, name, platform) =>
    name === "@react-native-google-signin/google-signin"
      ? { type: "sourceFile", filePath: require.resolve("./stubs/google-signin.js") }
      : context.resolveRequest(context, name, platform);
}

// Removed custom transformer override because it breaks NativeWind CSS extraction in release builds

module.exports = withNativeWind(config, { input: "./app/global.css" });