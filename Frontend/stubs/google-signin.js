// Replaces @react-native-google-signin in the F-Droid build (see metro.config.js).
// The Google buttons are hidden there, so none of this runs.
const unavailable = async () => { throw new Error("Google sign-in is not available in this version"); };
export const GoogleSignin = { configure() {}, hasPlayServices: unavailable, signIn: unavailable, signOut: async () => null };
export const statusCodes = {};
