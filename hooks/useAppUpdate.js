import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { getSetting, setSetting } from "../db/citiesDb";
import { track } from "../utils/analytics";

/* ------------------------------------------------------------------
 * useAppUpdate — "a new version is on Google Play" card.
 *
 * Asks Google Play itself (In-App Updates, `expo-in-app-updates`) once,
 * a few seconds after start, so the weather loads first. Play knows the
 * newest release for this phone, so there's no version list to maintain.
 * Only works for installs that came from Play: dev builds, sideloaded
 * APKs and emulators just get an error → logged, no card.
 *
 * "Update" starts Play's own flow (it downloads in the background, then
 * the library restarts the app into the new version). The Play Console
 * update priority decides the type: 0–3 flexible, 4–5 full-screen.
 * "Not now" hides the card until Play has a NEWER version than the one
 * waved away (setting "updateSkipped" = that versionCode).
 * Returns { available, update, later }.
 * ------------------------------------------------------------------ */

const CHECK_DELAY_MS = 5000;
// true = show the card without asking Play (to preview it in dev / test builds). Keep false when done.
const DEBUG_SHOW_CARD = false;

// Loaded lazily: the native module only exists in Android builds (not web / Expo Go)
function updates() {
    try {
        return require("expo-in-app-updates");
    } catch {
        return null;
    }
}

export default function useAppUpdate() {
    const [storeVersion, setStoreVersion] = useState(DEBUG_SHOW_CARD ? "debug" : null);

    useEffect(() => {
        if (Platform.OS !== "android" || __DEV__ || DEBUG_SHOW_CARD) return;
        let alive = true;
        const timer = setTimeout(async () => {
            try {
                const lib = updates();
                if (!lib) return;
                const info = await lib.checkForUpdate();
                console.log("[update] play says:", JSON.stringify(info));
                if (!info.updateAvailable || !alive) return;
                const version = String(info.storeVersion ?? "new");
                if ((await getSetting("updateSkipped", "")) === version) return;
                if (alive) setStoreVersion(version);
            } catch (err) {
                // Normal outside Play installs (ERR_CHECK_FOR_UPDATE)
                console.log("[update] check skipped:", err.message);
            }
        }, CHECK_DELAY_MS);
        return () => {
            alive = false;
            clearTimeout(timer);
        };
    }, []);

    return {
        available: storeVersion != null,
        update: async () => {
            track("app_update", { choice: "update" });
            try {
                const started = await updates()?.startUpdate();
                console.log("[update] flow started:", started);
                if (started) setStoreVersion(null);
            } catch (err) {
                console.warn("[update] couldn't start:", err.message);
            }
        },
        later: () => {
            track("app_update", { choice: "later" });
            setSetting("updateSkipped", storeVersion);
            setStoreVersion(null);
        },
    };
}
