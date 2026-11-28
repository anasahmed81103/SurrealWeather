import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { getSetting, setSetting } from "../db/citiesDb";
import { hasHomeWidget } from "../widgets/updateWidget";

/* ------------------------------------------------------------------
 * useFirstRunOffers — the friendly nudges, never more than one card:
 *
 *   offer (a card in the list, once each, until answered):
 *     "sound"  — try the ambient sounds (sound is off by default)
 *     "widget" — add a widget (Android, from the 2nd open, if none placed)
 *
 *   soundNudge (a small bubble under the 🔊 button, once in a while):
 *     only while sound is off, after the sound card was answered on an
 *     EARLIER open, every NUDGE_EVERY-th open. "No thanks" → never again
 *     (setting "soundNudge" = "never"); ignoring it just hides it for now.
 *
 * (The morning forecast doesn't need a card: it's on by default and asks
 * for permission once on first launch — hooks/useDailyNotes.js.)
 *
 * Returns { offer, done(name), soundNudge, hideNudge(forever) }.
 * ------------------------------------------------------------------ */

const NUDGE_EVERY = 4; // opens

export default function useFirstRunOffers(soundOn) {
    const [state, setState] = useState(null); // null while loading
    const [nudgeHidden, setNudgeHidden] = useState(false);

    useEffect(() => {
        (async () => {
            try {
                const opens = Number(await getSetting("opens", "0")) + 1;
                await setSetting("opens", String(opens));
                const soundAsked = (await getSetting("soundAsked", "no")) === "yes";
                const nudgeNever = (await getSetting("soundNudge", "")) === "never";
                let widgetAsked = (await getSetting("widgetAsked", "no")) === "yes";
                // Already has a widget → nothing to offer
                if (!widgetAsked && (Platform.OS !== "android" || (await hasHomeWidget()))) widgetAsked = true;
                // Nudge only on some opens, and never in the same session as the sound card
                const nudgeDue = soundAsked && !nudgeNever && opens % NUDGE_EVERY === 0;
                console.log("[offers] open #", opens, { soundAsked, widgetAsked, nudgeDue });
                setState({ opens, soundAsked, widgetAsked, nudgeDue });
            } catch (err) {
                console.warn("[offers] couldn't read settings:", err.message);
                setState({ opens: 1, soundAsked: true, widgetAsked: true, nudgeDue: false }); // show nothing rather than nag
            }
        })();
    }, []);

    const done = (name) => {
        setState((s) => ({ ...s, [`${name}Asked`]: true }));
        setSetting(`${name}Asked`, "yes").catch(() => {});
    };

    const hideNudge = (forever) => {
        setNudgeHidden(true);
        if (forever) setSetting("soundNudge", "never").catch(() => {});
    };

    let offer = null;
    if (state) {
        if (!state.soundAsked) offer = "sound";
        else if (!state.widgetAsked && state.opens >= 2) offer = "widget";
    }

    return { offer, done, soundNudge: Boolean(state?.nudgeDue) && !soundOn && !nudgeHidden, hideNudge };
}
