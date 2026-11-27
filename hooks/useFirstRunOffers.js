import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { getSetting, setSetting } from "../db/citiesDb";
import { hasHomeWidget } from "../widgets/updateWidget";

/* ------------------------------------------------------------------
 * useFirstRunOffers — decides which ONE friendly offer card to show,
 * so a new user is never hit with several at once:
 *
 *   1. "sound"  — try the ambient sounds (sound is off by default)
 *   2. "notes"  — the 7:30 morning forecast (only once 1 is answered)
 *   3. "widget" — add a widget to the home screen (Android, from the
 *                 2nd app open, only if no widget is placed yet)
 *
 * Each is shown until answered, then never again (saved settings
 * "soundAsked", "widgetAsked"; notes keep their own "dailyNotes" setting).
 *
 *   notesPending: true while the morning-note question is still open
 * Returns { offer: "sound" | "notes" | "widget" | null, done(name) }.
 * ------------------------------------------------------------------ */

export default function useFirstRunOffers(notesPending) {
    const [state, setState] = useState(null); // null while loading

    useEffect(() => {
        (async () => {
            try {
                const opens = Number(await getSetting("opens", "0")) + 1;
                await setSetting("opens", String(opens));
                const soundAsked = (await getSetting("soundAsked", "no")) === "yes";
                let widgetAsked = (await getSetting("widgetAsked", "no")) === "yes";
                // Already has a widget → nothing to offer
                if (!widgetAsked && (Platform.OS !== "android" || (await hasHomeWidget()))) widgetAsked = true;
                console.log("[offers] open #", opens, { soundAsked, widgetAsked });
                setState({ opens, soundAsked, widgetAsked });
            } catch (err) {
                console.warn("[offers] couldn't read settings:", err.message);
                setState({ opens: 1, soundAsked: true, widgetAsked: true }); // show nothing rather than nag
            }
        })();
    }, []);

    const done = (name) => {
        setState((s) => ({ ...s, [`${name}Asked`]: true }));
        setSetting(`${name}Asked`, "yes").catch(() => {});
    };

    let offer = null;
    if (state) {
        if (!state.soundAsked) offer = "sound";
        else if (notesPending) offer = "notes";
        else if (!state.widgetAsked && state.opens >= 2) offer = "widget";
    }

    return { offer, done };
}
