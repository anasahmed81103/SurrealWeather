import { getWeatherInfo } from "../utils/weatherCodes";
import { temp, tempDelta } from "../utils/units";

/* ------------------------------------------------------------------
 * dailyMessage — the text of the morning notification for one day of
 * the 7-day forecast. Pure functions, no side effects.
 *
 *   title: "⛅ Partly cloudy in Karachi"
 *   body:  "34° / 26° · Rain likely (70%) — take an umbrella. 4° warmer than yesterday."
 *
 * Advice rules are read top to bottom: the first that matches wins,
 * so the most useful thing (storms, rain) beats the nice-to-know (UV, heat).
 * ------------------------------------------------------------------ */

const EMOJI = {
    clear: "☀️",
    partly: "⛅",
    cloudy: "☁️",
    fog: "🌫️",
    rain: "🌧️",
    snow: "❄️",
    thunder: "⛈️",
};

// Calm words for days with nothing special going on
const CALM = {
    clear: "Clear skies — a lovely day to be outside.",
    partly: "A pleasant mix of sun and cloud.",
    cloudy: "Grey and calm today.",
    fog: "Foggy start — take it slow on the road.",
};

function advice({ kind, rain, uv, max, min }) {
    if (kind === "thunder") return "Storms expected — stay in when it rumbles.";
    if (kind === "snow") return "Snow on the way — wrap up warm.";
    if (rain >= 60) return `Rain likely (${rain}%) — take an umbrella.`;
    if (kind === "rain") return "Some rain today — take an umbrella.";
    if (rain >= 30) return `Maybe a shower (${rain}%) — an umbrella won't hurt.`;
    if (uv >= 8) return "UV is very high — sunscreen and shade at midday.";
    if (max >= 35) return "A hot one — drink plenty of water.";
    if (min <= 3) return "Cold start — grab a warm layer.";
    return CALM[kind] || CALM.cloudy;
}

/** Notification text for day `i` of `daily` (Open-Meteo daily arrays). */
export function buildDailyMessage(cityName, daily, i) {
    const { label, kind } = getWeatherInfo(daily.weather_code[i]);
    const max = Math.round(daily.temperature_2m_max[i]);
    const min = Math.round(daily.temperature_2m_min[i]);
    const rain = Math.round(daily.precipitation_probability_max?.[i] ?? 0);
    const uv = daily.uv_index_max?.[i] ?? 0;

    // Advice rules work in °C; only the numbers shown follow the user's units
    let body = `${temp(daily.temperature_2m_max[i])}° / ${temp(daily.temperature_2m_min[i])}° · ${advice({ kind, rain, uv, max, min })}`;

    // A big swing from the day before is worth a mention
    if (i > 0) {
        const diff = max - Math.round(daily.temperature_2m_max[i - 1]);
        if (diff >= 4) body += ` ${tempDelta(diff)}° warmer than yesterday.`;
        if (diff <= -4) body += ` ${tempDelta(-diff)}° cooler than yesterday.`;
    }

    return { title: `${EMOJI[kind] || "🌤️"} ${label} in ${cityName}`, body };
}

/** Sent the morning after the forecast runs out (app not opened for a week). */
export function buildComebackMessage(cityName) {
    return {
        title: `🌤️ A new week of weather in ${cityName}`,
        body: "Your forecast has run out — tap to see what the sky is planning next.",
    };
}
