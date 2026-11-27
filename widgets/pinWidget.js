import { Platform, ToastAndroid } from "react-native";

/* ------------------------------------------------------------------
 * pinWidget — asks the launcher to add our Clock & Weather widget to the
 * home screen (Android 8+, the launcher shows its own "Add" popup).
 *
 * Some launchers can't do this; then we explain how to add it by hand.
 * Lazy require: the widget library needs native code (not on web / iOS /
 * Expo Go). Never throws. Returns true if the launcher took the request.
 * ------------------------------------------------------------------ */

const WIDGET = "ClockWeather"; // the most useful one: live clock + weather
const BY_HAND = "Long-press your home screen → Widgets → Surreal Weather";

export const canPinWidget = Platform.OS === "android";

export async function pinWidget() {
    if (!canPinWidget) return false;
    try {
        const { requestPinWidget } = require("react-native-android-widget");
        const ok = await requestPinWidget({ widgetName: WIDGET });
        console.log("[widget] pin request:", ok ? "sent" : "not supported by launcher");
        if (!ok) ToastAndroid.show(BY_HAND, ToastAndroid.LONG);
        return ok;
    } catch (err) {
        console.warn("[widget] pin failed:", err.message);
        ToastAndroid.show(BY_HAND, ToastAndroid.LONG);
        return false;
    }
}
