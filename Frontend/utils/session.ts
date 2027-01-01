import AsyncStorage from "@react-native-async-storage/async-storage";
import { ClearPushToken } from "../api/apiCall";
import { clearUser } from "../store/reducer";
import { store } from "../store/store";
import { cancelAllAssignmentNotifications } from "./notificationScheduler";
import * as SecureStore from "./secureStore";

const isUserData = (key: string) =>
  key.startsWith("cached_") || key === "background_user" || key === "last_background_sync";

/** Removes everything this device stores about the signed-in user */
export const clearSession = async () => {
  await SecureStore.deleteItemAsync("authToken");
  await SecureStore.deleteItemAsync("userProfile");
  try {
    const keys = (await AsyncStorage.getAllKeys()).filter(isUserData);
    if (keys.length) await AsyncStorage.multiRemove(keys);
  } catch (e) {
    console.warn("Could not clear cached data:", e);
  }
  await cancelAllAssignmentNotifications();
  store.dispatch(clearUser());
};

export const signOut = async () => {
  // Needs the token, so it goes first. Signing out must still work offline.
  await ClearPushToken().catch(() => {});
  await clearSession();
};
