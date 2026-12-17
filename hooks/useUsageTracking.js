import { useEffect, useRef } from "react";
import * as Notifications from "expo-notifications";
import { setUserProperty, track, trackScreen } from "../utils/analytics";

/* ------------------------------------------------------------------
 * useUsageTracking — the "passive" analytics of the main screen, so the
 * screen itself only logs taps:
 *   - screen_view: the app is one screen with sheets on top, so the
 *     topmost open sheet counts as the screen (else "weather")
 *   - weather_view: once per city weather shown (sky kind + day phase)
 *   - user properties: sound, units, morning note (to split reports)
 *   - notification_open: the app was opened from the 7:30 note
 * `open` = { picker, settings, share, outlook, feedback, apps } booleans.
 * ------------------------------------------------------------------ */

// [open-flag, screen name], topmost sheet first
const SCREENS = [
    ["feedback", "feedback"],
    ["apps", "more_apps"],
    ["outlook", "climate_outlook"],
    ["share", "share"],
    ["settings", "settings"],
    ["picker", "city_picker"],
];

export default function useUsageTracking({ open, cityName, isHome, weatherTime, sky, phase, soundOn, tempUnit, notesOn }) {
    // Topmost first: the first open sheet in this list is the screen
    const screen = SCREENS.find(([key]) => open[key])?.[1] ?? "weather";
    // NOTE: effects here use { } bodies on purpose — an effect must return nothing or a
    // cleanup function. Returning null (e.g. `a && b()`) crashes React on the next change.
    useEffect(() => {
        trackScreen(screen);
    }, [screen]);

    // weatherTime changes on every fresh load (open, city change, refresh)
    useEffect(() => {
        if (weatherTime) track("weather_view", { sky, phase, home: isHome ? "yes" : "no" });
    }, [cityName, weatherTime]);

    useEffect(() => {
        setUserProperty("sound", soundOn ? "on" : "off");
    }, [soundOn]);
    useEffect(() => {
        if (tempUnit) setUserProperty("units_temp", tempUnit);
    }, [tempUnit]);
    useEffect(() => {
        setUserProperty("morning_note", notesOn ? "on" : "off");
    }, [notesOn]);

    // Tapped notification → reported once (the same response is returned again after a reload)
    const response = Notifications.useLastNotificationResponse();
    const seen = useRef(null);
    useEffect(() => {
        const id = response?.notification?.request?.identifier;
        if (!id || seen.current === id) return;
        seen.current = id;
        track("notification_open");
    }, [response]);
}
