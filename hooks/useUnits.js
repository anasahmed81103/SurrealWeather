import { useEffect, useState } from "react";
import { getUnits, loadUnits, setUnitChoice } from "../utils/units";
import { updateWidget } from "../widgets/updateWidget";

/* ------------------------------------------------------------------
 * useUnits — the user's units for the screen (see utils/units.js).
 *
 * `home` = the home city ({ lat, lng }): "auto" units follow its country.
 * Returns { units, ready, change(kind, value) }:
 *   units  { temp: "c"|"f", wind: "kmh"|"mph"|"ms", choice, auto }
 *   ready  false until the saved choice is read (so °C never flashes before °F)
 * Changing units re-renders the screen (new `units` object) and redraws
 * the home-screen widgets.
 * ------------------------------------------------------------------ */

export default function useUnits(home) {
    const [units, setUnits] = useState(null);

    useEffect(() => {
        loadUnits(home?.lat, home?.lng).then(setUnits);
    }, [home?.lat, home?.lng]);

    const change = async (kind, value) => {
        setUnits(await setUnitChoice(kind, value, home?.lat, home?.lng));
        updateWidget(); // widgets show temperatures too
    };

    return { units: units ?? getUnits(home?.lat, home?.lng), ready: units !== null, change };
}
