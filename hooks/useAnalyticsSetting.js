import { useEffect, useState } from "react";
import { isAvailable, isEnabled, setEnabled } from "../utils/analytics";

/* ------------------------------------------------------------------
 * useAnalyticsSetting — the "Usage stats" switch in Settings.
 * ON by default; turning it off stops Analytics + Crashlytics at once.
 * `available` is false on web / Expo Go, where the row is hidden.
 * Returns { available, statsOn, toggleStats }.
 * ------------------------------------------------------------------ */

export default function useAnalyticsSetting() {
    const [statsOn, setStatsOn] = useState(true);

    useEffect(() => {
        isEnabled().then(setStatsOn);
    }, []);

    const toggleStats = () => {
        const next = !statsOn;
        setStatsOn(next);
        setEnabled(next);
    };

    return { available: isAvailable, statsOn, toggleStats };
}
