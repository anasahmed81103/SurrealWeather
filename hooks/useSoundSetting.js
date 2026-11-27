import { useEffect, useState } from "react";
import { getSetting, setSetting } from "../db/citiesDb";

/* ------------------------------------------------------------------
 * useSoundSetting — the user's sound on/off choice, saved on the phone.
 * Sound is OFF by default (a weather app making noise on a bus is a quick
 * uninstall); a one-time card invites the user to try it (OfferCard "sound").
 * Returns [soundOn, toggleSound, setSound].
 * ------------------------------------------------------------------ */

export default function useSoundSetting() {
    const [soundOn, setSoundOn] = useState(false);

    useEffect(() => {
        getSetting("sound", "off")
            .then((value) => setSoundOn(value !== "off"))
            .catch((err) => console.warn("[settings] couldn't read sound setting:", err.message));
    }, []);

    const setSound = (next) => {
        setSoundOn(next);
        setSetting("sound", next ? "on" : "off").catch((err) =>
            console.warn("[settings] couldn't save sound setting:", err.message)
        );
    };
    const toggleSound = () => setSound(!soundOn);

    return [soundOn, toggleSound, setSound];
}
