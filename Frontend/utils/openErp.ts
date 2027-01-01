import { Linking } from "react-native";
import * as WebBrowser from "expo-web-browser";
import { ERP_URL } from "../constants/erp";

/**
 * Opens the ERP in a Chrome tab on top of the app, where the student may already be signed in to
 * Google. Not a WebView: some phones reject the ERP login site's certificate there.
 */
export const openErp = async () => {
  // Kept in recent apps, so switching away for a login code doesn't close the tab
  const options = { showInRecents: true, toolbarColor: "#101216" };
  try {
    await WebBrowser.openBrowserAsync(ERP_URL, { ...options, browserPackage: "com.android.chrome" });
  } catch {
    // No Chrome: use whichever browser the phone has
    await WebBrowser.openBrowserAsync(ERP_URL, options).catch(() => Linking.openURL(ERP_URL));
  }
};
