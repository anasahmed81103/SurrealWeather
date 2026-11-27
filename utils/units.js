import { getSetting, setSetting } from "../db/citiesDb";
import { countryAt } from "./countryAt";

/* ------------------------------------------------------------------
 * units — °C/°F and km/h / mph / m/s for everything the user reads.
 *
 * All data and all logic stay METRIC (°C, km/h, mm): colours, "warming
 * up" rules, climate maths, notification advice. Only the text shown is
 * converted, with these helpers:
 *
 *   temp(c)        → rounded number in the user's unit    (28 → 82)
 *   tempDelta(dc)  → a difference, scaled not shifted     (+3°C → +5°F)
 *   wind(kmh)      → rounded number;  windUnit() → "mph"
 *   rainText(mm)   → "12 mm" or "0.5 in"
 *
 * Settings "tempUnit" ("auto" | "c" | "f") and "windUnit" ("auto" |
 * "kmh" | "mph" | "ms"). "auto" follows the country of the home city
 * (which follows the phone), else the phone's region: a US user gets
 * °F + mph + inches, a UK user °C + mph, everyone else °C + km/h.
 *
 * Kept as module state (not React state) because the widgets and the
 * morning notification also show temperatures, outside React. Call
 * loadUnits() before drawing; the app re-renders via hooks/useUnits.js.
 * ------------------------------------------------------------------ */

// Countries that use Fahrenheit (US + territories, and a few others)
const FAHRENHEIT = new Set(["US", "PR", "GU", "VI", "AS", "MP", "UM", "LR", "BS", "BZ", "KY", "PW", "FM", "MH"]);
// Road signs in miles per hour
const MPH = new Set([...FAHRENHEIT, "GB", "IM", "JE", "GG", "MM", "AG", "DM", "GD", "KN", "LC", "VC", "WS"]);

const WIND_LABELS = { kmh: "km/h", mph: "mph", ms: "m/s" };

let choice = { temp: "auto", wind: "auto" }; // what the user picked
let active = { temp: "c", wind: "kmh" }; // what "auto" resolved to

/** The phone's region, e.g. "US" from "en-US" (null if unknown) */
function phoneRegion() {
    try {
        const locale = Intl.DateTimeFormat().resolvedOptions().locale || "";
        return locale.match(/[-_]([A-Z]{2})\b/)?.[1] ?? null;
    } catch {
        return null;
    }
}

/** Default units for a country code (null → metric) */
export function unitsForCountry(cc) {
    return { temp: FAHRENHEIT.has(cc) ? "f" : "c", wind: MPH.has(cc) ? "mph" : "kmh" };
}

function resolve(lat, lng) {
    const cc = (lat != null && lng != null ? countryAt(lat, lng) : null) || phoneRegion();
    const auto = unitsForCountry(cc);
    active = {
        temp: choice.temp === "auto" ? auto.temp : choice.temp,
        wind: choice.wind === "auto" ? auto.wind : choice.wind,
    };
    return { cc, auto };
}

/**
 * Read the saved choice and resolve "auto" for the home city at (lat, lng).
 * Never throws. Returns getUnits().
 */
export async function loadUnits(lat, lng) {
    try {
        choice = {
            temp: await getSetting("tempUnit", "auto"),
            wind: await getSetting("windUnit", "auto"),
        };
    } catch (err) {
        console.warn("[units] couldn't read settings:", err.message);
    }
    const { cc } = resolve(lat, lng);
    console.log("[units]", cc ?? "?", choice, "→", active);
    return getUnits(lat, lng);
}

/** Save a choice: kind "temp" | "wind", value "auto" or a unit */
export async function setUnitChoice(kind, value, lat, lng) {
    choice = { ...choice, [kind]: value };
    setSetting(kind === "temp" ? "tempUnit" : "windUnit", value).catch((err) =>
        console.warn("[units] couldn't save:", err.message)
    );
    resolve(lat, lng);
    return getUnits(lat, lng);
}

/** Snapshot for React: { temp, wind, choice, auto } — a new object each time, so state updates */
export function getUnits(lat, lng) {
    const { auto } = resolve(lat, lng);
    return { ...active, choice: { ...choice }, auto };
}

/** Short key that changes whenever the shown units change (memo keys) */
export const unitsKey = () => `${active.temp}${active.wind}`;

export const temp = (c) => Math.round(active.temp === "f" ? (c * 9) / 5 + 32 : c);
export const tempDelta = (dc) => Math.round(active.temp === "f" ? (dc * 9) / 5 : dc);
export const tempLetter = () => (active.temp === "f" ? "F" : "C");

export function wind(kmh) {
    if (active.wind === "mph") return Math.round(kmh / 1.609);
    if (active.wind === "ms") return Math.round(kmh / 3.6);
    return Math.round(kmh);
}
export const windUnit = () => WIND_LABELS[active.wind];

/** Rain amounts follow the temperature system: inches with °F, mm otherwise */
export function rainText(mm) {
    if (active.temp === "f") return `${(mm / 25.4).toFixed(mm >= 25.4 ? 0 : 1)} in`;
    return `${Math.round(mm)} mm`;
}
