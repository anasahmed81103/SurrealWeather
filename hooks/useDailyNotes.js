import { useEffect, useState } from "react";
import { Linking } from "react-native";
import { getSetting, setSetting } from "../db/citiesDb";
import {
    scheduleDailyNotes,
    cancelDailyNotes,
    requestPermission,
    hasPermission,
    resetScheduleMemo,
} from "../notifications/scheduleDaily";

/* ------------------------------------------------------------------
 * useDailyNotes — the "morning forecast" notification on/off switch.
 *
 * Saved setting "dailyNotes": "ask" (not decided yet) | "on" | "off".
 * While "ask", the screen shows a small card offering to turn it on
 * (we never fire the system popup without the user asking for it).
 * While "on", every new home-city forecast reschedules the week's notes.
 *
 * `units` (from useUnits): changing °C/°F rewrites the scheduled notes.
 * Returns { notesOn, askVisible, enable, dismiss, toggle }.
 * ------------------------------------------------------------------ */

export default function useDailyNotes(cityName, weather, isHome, units) {
    const [choice, setChoice] = useState(null); // null while loading the setting

    const save = (value) => {
        setChoice(value);
        setSetting("dailyNotes", value).catch((err) => console.warn("[notify] couldn't save setting:", err.message));
    };

    // Load the saved choice. If it's "on" but the user blocked notifications in
    // system settings since, show it as off so the bell doesn't lie.
    useEffect(() => {
        (async () => {
            const saved = await getSetting("dailyNotes", "ask").catch(() => "ask");
            if (saved === "on" && !(await hasPermission())) {
                console.log("[notify] permission was revoked — showing as off");
                return setChoice("off");
            }
            setChoice(saved);
        })();
    }, []);

    // Keep the week's notes in step with the latest home forecast
    useEffect(() => {
        if (choice === "on" && isHome && weather) scheduleDailyNotes(cityName, weather);
    }, [choice, isHome, weather, cityName, units?.temp]);

    const enable = async () => {
        const result = await requestPermission();
        if (result === "granted") {
            resetScheduleMemo();
            return save("on");
        }
        // Blocked for good: the only way back is the system settings page
        if (result === "blocked") Linking.openSettings().catch(() => {});
        save("off");
    };

    const disable = () => {
        save("off");
        cancelDailyNotes();
    };

    return {
        notesOn: choice === "on",
        askVisible: choice === "ask",
        enable,
        dismiss: () => save("off"),
        toggle: () => (choice === "on" ? disable() : enable()),
    };
}
