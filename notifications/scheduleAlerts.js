import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { getSetting, setSetting } from "../db/citiesDb";
import { hasPermission } from "./scheduleDaily";
import { nextEvent, alertText } from "../utils/weatherAlerts";

/* ------------------------------------------------------------------
 * scheduleAlerts — "🌧️ Rain around 3 PM, for about 2 hours" notifications.
 *
 * Local notifications only (no server, no push): every time the HOME
 * city's forecast is fresh — the app opening, or the widget's 30-min
 * background refresh — the next two wet spells (utils/weatherAlerts.js)
 * get a note LEAD_MS before they start, replacing the old ones.
 * Spells more than HORIZON_MS away are left for a later, fresher forecast.
 *
 * Each spell is announced once: "alertsSent" remembers spells whose note
 * already went off, so a later refresh doesn't repeat it.
 * Setting "weatherAlerts": "on" (default) | "off". Needs the same
 * notification permission as the morning note. Never throws; logs [alerts].
 * ------------------------------------------------------------------ */

const CHANNEL_ID = "alerts";
const ID_PREFIX = "alert-"; // scheduleDaily leaves these alone
const LEAD_MS = 45 * 60 * 1000;
const HORIZON_MS = 12 * 3600 * 1000;
const MIN_NOTICE_MS = 5 * 60 * 1000; // starting sooner than this: too late to warn
const MAX_SPELLS = 2;
const supported = Platform.OS !== "web";

export const alertsEnabled = async () => (await getSetting("weatherAlerts", "on").catch(() => "on")) === "on";

async function ensureChannel() {
    if (Platform.OS !== "android") return;
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: "Rain & storm alerts",
        description: "A heads-up before rain, snow or a storm starts in your home city",
        importance: Notifications.AndroidImportance.HIGH,
    });
}

export async function cancelWeatherAlerts() {
    if (!supported) return;
    try {
        const all = await Notifications.getAllScheduledNotificationsAsync();
        const ours = all.filter((n) => n.identifier?.startsWith(ID_PREFIX));
        await Promise.all(ours.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
    } catch (err) {
        console.warn("[alerts] cancel failed:", err.message);
    }
}

const readSent = async () => {
    try {
        return JSON.parse(await getSetting("alertsSent", "{}")) || {};
    } catch {
        return {};
    }
};

/** Replace the scheduled alerts with ones from this (home city) forecast. */
export async function scheduleWeatherAlerts(cityName, weather) {
    if (!supported || !weather?.hourly) return;
    try {
        if (!(await alertsEnabled()) || !(await hasPermission())) return cancelWeatherAlerts();

        const now = Date.now();
        const sent = await readSent();
        // forget spells from more than two days ago
        for (const key of Object.keys(sent)) if (sent[key] < now - 2 * 24 * 3600 * 1000) delete sent[key];

        // The next spells, one after another
        const spells = [];
        let from = now;
        while (spells.length < MAX_SPELLS) {
            const e = nextEvent(weather, from);
            if (!e || e.startMs - now > HORIZON_MS) break;
            spells.push(e);
            from = e.endMs;
        }

        await cancelWeatherAlerts();
        await ensureChannel();
        let count = 0;
        for (const e of spells) {
            const key = `${e.kind}@${e.startMs}`;
            if (e.ongoing || e.startMs - now < MIN_NOTICE_MS) continue;
            if (sent[key] && sent[key] <= now) continue; // already announced
            // same kind announced in the last 3 h: probably this spell, moved by a newer forecast
            const recent = Object.entries(sent).some(([k, t]) => k.startsWith(`${e.kind}@`) && t <= now && now - t < 3 * 3600 * 1000);
            if (recent) continue;
            const when = Math.max(e.startMs - LEAD_MS, now + 60 * 1000);
            const { title, body } = alertText(e, cityName);
            await Notifications.scheduleNotificationAsync({
                identifier: `${ID_PREFIX}${count}`,
                content: { title, body, data: { kind: "weatherAlert" } },
                trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(when), channelId: CHANNEL_ID },
            });
            sent[key] = when;
            count++;
            console.log(`[alerts] ${title} → note at ${new Date(when).toString()}`);
        }
        await setSetting("alertsSent", JSON.stringify(sent));
        if (!count) console.log("[alerts] nothing to announce for", cityName);
    } catch (err) {
        console.warn("[alerts] scheduling failed:", err.message);
    }
}
