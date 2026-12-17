import { formatHour, parseCityTime } from "./time";

/* ------------------------------------------------------------------
 * weatherAlerts — "rain / snow / a storm is about to start, for about
 * N hours", worked out from the hourly forecast we already download
 * (weather_code + precipitation_probability, city-local times). No
 * extra requests. Pure functions, no React.
 *
 *   nextEvent(weather)  → the coming (or ongoing) wet spell, or null
 *   alertText(event, city) → { title, body } for the notification
 *   cardText(event)     → { title, body } for the on-screen card
 *
 * An hour counts as wet when its weather code is drizzle / rain / snow /
 * storm AND the chance of rain is at least MIN_CHANCE (when given).
 * A spell = consecutive wet hours; its kind is the worst one inside
 * (storm > snow > rain > drizzle). Precision is one hour ("around 3 PM").
 * ------------------------------------------------------------------ */

const MIN_CHANCE = 40; // %
const HOUR_MS = 3600 * 1000;

// WMO weather codes → kind (+ heavy)
function kindOf(code) {
    if (code >= 95) return "storm";
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
    if (code >= 51 && code <= 57) return "drizzle";
    return null;
}
const HEAVY = new Set([65, 67, 75, 82, 86, 99]);
const RANK = { drizzle: 1, rain: 2, snow: 3, storm: 4 };

export const KINDS = {
    storm: { icon: "weather-lightning-rainy", tint: "#FCA5A5", emoji: "⛈️", word: "A thunderstorm", tip: "Best to stay indoors if you can." },
    snow: { icon: "weather-snowy-heavy", tint: "#BAE6FD", emoji: "❄️", word: "Snow", tip: "Roads and paths may get slippery." },
    rain: { icon: "weather-pouring", tint: "#7DD3FC", emoji: "🌧️", word: "Rain", tip: "Good time to grab an umbrella ☂️" },
    drizzle: { icon: "weather-partly-rainy", tint: "#A5B4FC", emoji: "🌦️", word: "Light drizzle", tip: "A light jacket should do." },
};

/**
 * The next wet spell in the hourly forecast:
 * { kind, heavy, chance, startMs, endMs, hours, ongoing, open, start, end }
 * startMs / endMs are real moments (epoch); start / end are city times for display.
 * `open` = the spell runs to the end of the forecast (so "at least N hours").
 */
export function nextEvent(weather, nowMs = Date.now()) {
    const h = weather?.hourly;
    if (!h?.time?.length) return null;
    const offsetMs = (weather.utc_offset_seconds ?? 0) * 1000;
    const atMs = (i) => parseCityTime(h.time[i]).getTime() - offsetMs; // city clock → epoch

    const wet = (i) => {
        const chance = h.precipitation_probability?.[i];
        return kindOf(h.weather_code[i]) && (chance == null || chance >= MIN_CHANCE);
    };

    // First hour that hasn't ended yet
    let i = h.time.findIndex((_, k) => atMs(k) + HOUR_MS > nowMs);
    if (i < 0) return null;
    while (i < h.time.length && !wet(i)) i++;
    if (i >= h.time.length) return null;

    const first = i;
    let kind = null;
    let heavy = false;
    let chance = 0;
    for (; i < h.time.length && wet(i); i++) {
        const k = kindOf(h.weather_code[i]);
        if (!kind || RANK[k] > RANK[kind]) kind = k;
        heavy = heavy || HEAVY.has(h.weather_code[i]);
        chance = Math.max(chance, h.precipitation_probability?.[i] ?? 0);
    }
    const startMs = atMs(first);
    const endMs = atMs(i - 1) + HOUR_MS;
    return {
        kind,
        heavy,
        chance,
        startMs,
        endMs,
        hours: i - first,
        ongoing: startMs <= nowMs,
        open: i >= h.time.length,
        start: parseCityTime(h.time[first]),
        end: new Date(parseCityTime(h.time[i - 1]).getTime() + HOUR_MS),
    };
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const lasting = (e) =>
    e.open ? `at least ${plural(e.hours, "hour")}` : `about ${plural(e.hours, "hour")}, until around ${formatHour(e.end)}`;
const label = (e) => (e.heavy && e.kind !== "storm" ? `Heavy ${KINDS[e.kind].word.toLowerCase()}` : KINDS[e.kind].word);

// "in about 40 min" / "in about 2 hours" (used on the card, where "now" is live)
function fromNow(ms) {
    const mins = Math.max(1, Math.round(ms / 60000));
    if (mins < 60) return `in about ${mins} min`;
    return `in about ${plural(Math.round(mins / 60), "hour")}`;
}

/** Notification text, e.g. "🌧️ Rain around 3 PM" / "Expected in Karachi for about 2 hours, until around 5 PM. ..." */
export function alertText(e, city) {
    const k = KINDS[e.kind];
    const where = city ? ` in ${city}` : "";
    return {
        title: `${k.emoji} ${label(e)} around ${formatHour(e.start)}`,
        body: `Expected${where} for ${lasting(e)}${e.chance ? ` (${e.chance}% chance)` : ""}. ${k.tip}`,
    };
}

/** On-screen card text: starts soon, or already happening */
export function cardText(e, nowMs = Date.now()) {
    const k = KINDS[e.kind];
    if (e.ongoing) {
        return {
            title: `${label(e)} right now`,
            body: e.open ? `Likely to keep going for a while. ${k.tip}` : `Should ease around ${formatHour(e.end)}. ${k.tip}`,
        };
    }
    return {
        title: `${label(e)} ${fromNow(e.startMs - nowMs)}`,
        body: `Around ${formatHour(e.start)}, lasting ${lasting(e)}${e.chance ? ` · ${e.chance}% chance` : ""}.`,
    };
}
