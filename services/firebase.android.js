/* ------------------------------------------------------------------
 * firebase (Android) — the only file that talks to Firebase.
 * Google Analytics for apps (= Firebase Analytics) + Crashlytics.
 *
 * Metro picks this file on Android; everywhere else (web, iOS) it picks
 * firebase.js, which does nothing. In Expo Go the native module is
 * missing, so every call is wrapped and simply turns itself off.
 * Use utils/analytics.js from the app — never import this directly.
 * ------------------------------------------------------------------ */

let analytics = null;
let crashlytics = null;
let A = null; // @react-native-firebase/analytics module
let C = null; // @react-native-firebase/crashlytics module

try {
    A = require("@react-native-firebase/analytics");
    C = require("@react-native-firebase/crashlytics");
    analytics = A.getAnalytics();
    crashlytics = C.getCrashlytics();
    console.log("[analytics] firebase ready");
} catch (err) {
    console.log("[analytics] firebase not available here (Expo Go?):", err.message);
}

export const available = Boolean(analytics);

// Every call: never throws, never blocks the UI
const safe = (tag, fn) => {
    if (!analytics) return;
    try {
        Promise.resolve(fn()).catch((err) => console.warn(`[analytics] ${tag} failed:`, err.message));
    } catch (err) {
        console.warn(`[analytics] ${tag} failed:`, err.message);
    }
};

export const sendEvent = (name, params) => safe(name, () => A.logEvent(analytics, name, params));
export const sendScreen = (screen) =>
    safe("screen", () => A.logScreenView(analytics, { screen_name: screen, screen_class: screen }));
export const sendUserProperty = (name, value) => safe(name, () => A.setUserProperty(analytics, name, value));

// The user's "usage stats" switch: turns both collectors on/off (Firebase remembers it natively too)
export const setCollection = (enabled) => {
    safe("collection", () => A.setAnalyticsCollectionEnabled(analytics, enabled));
    safe("crash collection", () => C.setCrashlyticsCollectionEnabled(crashlytics, enabled));
};

// Non-fatal error (crashes are caught by Crashlytics on its own)
export const sendError = (err, tag) =>
    safe("error", () => {
        C.log(crashlytics, tag);
        C.recordError(crashlytics, err instanceof Error ? err : new Error(String(err)));
    });
