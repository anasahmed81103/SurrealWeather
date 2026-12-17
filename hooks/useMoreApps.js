import { useEffect, useState } from "react";
import { loadPromotions } from "../services/feedbackHub";

/* ------------------------------------------------------------------
 * useMoreApps — ShahKings' other apps (Feedback Hub promotions), for the
 * "More apps" sheet and the card at the bottom of the main page.
 * Fetched fresh whenever `visible` turns on (the hub guide asks for this,
 * so publishing changes show up) — the sheet on each open, the main page
 * once per app start, `delayMs` after it so the weather loads first.
 * Returns { status: "loading" | "ready" | "error", apps, retry }.
 * ------------------------------------------------------------------ */

export default function useMoreApps(visible, delayMs = 0) {
    const [apps, setApps] = useState([]);
    const [status, setStatus] = useState("loading");
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!visible) return;
        let alive = true;
        setStatus("loading");
        const timer = setTimeout(() => {
            loadPromotions()
                .then((items) => {
                    if (!alive) return;
                    console.log("[hub] promotions:", items.length);
                    setApps(items);
                    setStatus("ready");
                })
                .catch((err) => {
                    console.log("[hub] promotions failed:", err.message);
                    if (alive) setStatus("error");
                });
        }, delayMs);
        return () => {
            alive = false;
            clearTimeout(timer);
        };
    }, [visible, attempt]);

    return { status, apps, retry: () => setAttempt((n) => n + 1) };
}
