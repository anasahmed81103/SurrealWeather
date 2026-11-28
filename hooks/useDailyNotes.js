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
 * ON BY DEFAULT: while "ask", the system permission popup is shown once,
 * shortly after the first home forecast appears (so the user sees what it's
 * for). Granted → "on"; refused → "off", and we never ask by ourselves again
 * (the switch in Settings can still turn it on).
 * While "on", every new home-city forecast reschedules the week's notes.
 *
 * `units` (from useUnits): changing °C/°F rewrites the scheduled notes.
 * Returns { notesOn, enable, toggle }.
 * ------------------------------------------------------------------ */

const AUTO_ASK_DELAY_MS = 1500;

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

    // fromUser: the user flipped the switch (vs. the one automatic ask on first launch)
    const enable = async (fromUser = true) => {
        const result = await requestPermission();
        if (result === "granted") {
            resetScheduleMemo();
            return save("on");
        }
        // Blocked for good: the only way back is the system settings page — but only
        // send them there when they asked for it, never on the automatic first ask
        if (result === "blocked" && fromUser) Linking.openSettings().catch(() => {});
        save("off");
    };

    // First launch: ask once, a moment after the home forecast is on screen
    const hasWeather = Boolean(weather);
    useEffect(() => {
        if (choice !== "ask" || !isHome || !hasWeather) return;
        const timer = setTimeout(() => {
            console.log("[notify] first launch — asking for permission once");
            enable(false);
        }, AUTO_ASK_DELAY_MS);
        return () => clearTimeout(timer);
    }, [choice, isHome, hasWeather]);

    const disable = () => {
        save("off");
        cancelDailyNotes();
    };

    return {
        notesOn: choice === "on",
        enable,
        toggle: () => (choice === "on" ? disable() : enable(true)),
    };
}
