/**
 * Turns a fresh clone into the F-Droid version: no Google sign-in, Firebase, Play install
 * referrer or automatic updates. Reminders scheduled on the phone still work.
 *
 *   npm ci && node scripts/fdroid-prepare.js <firebase-stubs checkout>
 *
 * It changes package.json and node_modules, so never run it in your normal working folder.
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const file = (...p) => path.join(root, ...p);
const stubs = process.argv[2];

if (!stubs || !fs.existsSync(path.join(stubs, "firebase-messaging", "src"))) {
  throw new Error("Pass the path of a checkout of https://gitlab.com/freed-by-fdroid/firebase-stubs");
}
if (fs.existsSync(file(".env"))) throw new Error("Found .env, so this is not a fresh clone. Stopping.");

/** Fails when a library update changes the code, so Google code can't slip back in unnoticed */
const replace = (target, pattern, text) => {
  const before = fs.readFileSync(target, "utf8");
  const after = before.replace(pattern, text);
  if (after === before) throw new Error(`Nothing to replace in ${target}: ${pattern}`);
  fs.writeFileSync(target, after);
};

const REMOVED = ["@react-native-google-signin/google-signin", "expo-updates", "expo-dev-client", "expo-dev-launcher", "expo-dev-menu"];
const pkg = JSON.parse(fs.readFileSync(file("package.json"), "utf8"));
for (const name of REMOVED) {
  delete pkg.dependencies[name];
  fs.rmSync(file("node_modules", name), { recursive: true, force: true });
}
// F-Droid builds from source, not from the compiled libraries inside the npm packages
pkg.expo = { ...pkg.expo, autolinking: { android: { buildFromSource: [".*"] } } };
fs.writeFileSync(file("package.json"), JSON.stringify(pkg, null, 2) + "\n");

// Empty Firebase classes, so the local half of expo-notifications compiles
const notifications = file("node_modules", "expo-notifications", "android");
replace(path.join(notifications, "build.gradle"), /^.*com\.google\.firebase:.*\n/m, "");
fs.cpSync(path.join(stubs, "firebase-messaging", "src"), path.join(notifications, "src"), { recursive: true });

const application = file("node_modules", "expo-application", "android");
const module_ = path.join(application, "src/main/java/expo/modules/application/ApplicationModule.kt");
replace(path.join(application, "build.gradle"), /^.*com\.android\.installreferrer:.*\n/m, "");
replace(module_, /^import com\.android\.installreferrer\..*\n/gm, "");
replace(module_, /suspend fun getInstallReferrerAsync\(\)[\s\S]*?\n {2}}\n}\n/, 'suspend fun getInstallReferrerAsync(): String = ""\n}\n');

// Read by app.config.js, metro.config.js and the app
fs.writeFileSync(file(".env"), [
  "EXPO_PUBLIC_FDROID=1",
  "EXPO_PUBLIC_API_BASE_URL=https://async-server.vercel.app",
  "EXPO_PUBLIC_ORIGIN=app://async.android",
  "",
].join("\n"));
console.log("Ready for: npx expo prebuild --platform android --clean");
