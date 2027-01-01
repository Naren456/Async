import { Alert as NativeAlert, AlertButton, Platform } from "react-native";

/** Same as React Native's Alert, but it also works on web, where Alert.alert does nothing */
export const Alert = {
  alert(title: string, message?: string, buttons?: AlertButton[]) {
    if (Platform.OS !== "web") {
      NativeAlert.alert(title, message, buttons);
      return;
    }
    const text = message ? `${title}\n\n${message}` : title;
    const cancel = buttons?.find((b) => b.style === "cancel");
    const action = buttons?.find((b) => b.style !== "cancel");
    if (cancel && action) {
      (window.confirm(text) ? action : cancel).onPress?.();
    } else {
      window.alert(text);
      action?.onPress?.();
    }
  },
};
