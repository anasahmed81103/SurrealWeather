import { useEffect, useState } from "react";
import { Linking } from "react-native";
import { setSetting } from "../db/citiesDb";
import { hasPermission, requestPermission } from "../notifications/scheduleDaily";
import { alertsEnabled, cancelWeatherAlerts, scheduleWeatherAlerts } from "../notifications/scheduleAlerts";

/* ------------------------------------------------------------------
 * useWeatherAlerts — the "Rain & storm alerts" switch, and keeping the
 * alert notifications in step with the home city's latest forecast.
 *
 * ON by default (setting "weatherAlerts"), but it shares the notification
 * permission with the morning note: until the user allows notifications
 * (asked once on first launch by useDailyNotes) it shows as off.
 * `notesOn` is only a re-run trigger: right after that first "Allow",
 * the alerts get scheduled without waiting for the next forecast.
 * The widget's background refresh schedules them too (widgetTaskHandler).
 * Returns { alertsOn, toggle }.
 * ------------------------------------------------------------------ */

export default function useWeatherAlerts(cityName, weather, isHome, notesOn) {
    const [alertsOn, setAlertsOn] = useState(false);
    const [version, setVersion] = useState(0); // bump → re-check after a toggle

    useEffect(() => {
        (async () => setAlertsOn((await alertsEnabled()) && (await hasPermission())))();
    }, [notesOn, version]);

    useEffect(() => {
        if (alertsOn && isHome && weather) scheduleWeatherAlerts(cityName, weather);
    }, [alertsOn, isHome, weather, cityName]);

    const toggle = async () => {
        if (alertsOn) {
            await setSetting("weatherAlerts", "off");
            await cancelWeatherAlerts();
        } else {
            const result = await requestPermission();
            if (result === "blocked") Linking.openSettings().catch(() => {});
            await setSetting("weatherAlerts", "on");
        }
        setVersion((v) => v + 1);
    };

    return { alertsOn, toggle };
}
