import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { getSetting, setSetting } from "../db/citiesDb";
import { hasHomeWidget } from "../widgets/updateWidget";
import { buildDailyMessage, buildComebackMessage } from "./dailyMessage";
import { unitsKey } from "../utils/units";
import { pendingTips } from "./tips";

/* ------------------------------------------------------------------
 * scheduleDaily — the 7:30 AM "today's weather" notification.
 *
 * No background task and no extra network: every time the app has the
 * home city's forecast, it (re)schedules one local notification per
 * morning of the 7-day forecast it already downloaded, plus one
 * "come back" note the morning after the forecast runs out.
 * Opening the app again pushes everything a week forward.
 *
 * Tips (tips.js) ride along on the 2nd and 5th notes, one each.
 * Everything here is fire-and-forget: never throws, logs [notify].
 * ------------------------------------------------------------------ */

const HOUR = 7;
const MINUTE = 30;
const CHANNEL_ID = "daily";
const TIP_SLOTS = [1, 4]; // which upcoming notes carry a tip
const supported = Platform.OS !== "web";

// If the app is open at 7:30, still show the note
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
    }),
});

// Android needs a channel; it's also what users see under the app's notification settings
async function ensureChannel() {
    if (Platform.OS !== "android") return;
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: "Morning forecast",
        description: "Today's weather for your home city, once a day",
        importance: Notifications.AndroidImportance.DEFAULT,
    });
}

/** Ask the OS for permission. Returns "granted" | "denied" | "blocked" (must use system settings). */
export async function requestPermission() {
    if (!supported) return "denied";
    try {
        await ensureChannel(); // Android 13+ only shows the prompt once a channel exists
        const res = await Notifications.requestPermissionsAsync();
        console.log("[notify] permission:", res.status);
        if (res.granted) return "granted";
        return res.canAskAgain ? "denied" : "blocked";
    } catch (err) {
        console.warn("[notify] permission request failed:", err.message);
        return "denied";
    }
}

/** True if the OS currently lets us show notifications. */
export async function hasPermission() {
    if (!supported) return false;
    try {
        return (await Notifications.getPermissionsAsync()).granted;
    } catch {
        return false;
    }
}

// Everything scheduled except the rain / storm alerts (scheduleAlerts.js, ids "alert-…").
// Older versions scheduled morning notes without ids — those are caught here too.
async function cancelMorningNotes() {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    const mine = all.filter((n) => !n.identifier?.startsWith("alert-"));
    await Promise.all(mine.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}

export async function cancelDailyNotes() {
    if (!supported) return;
    try {
        await cancelMorningNotes();
        console.log("[notify] cancelled morning notes");
    } catch (err) {
        console.warn("[notify] cancel failed:", err.message);
    }
}

// "2026-11-22" → that day at 7:30 on the phone's clock
const morningOf = (isoDate) => {
    const [y, m, d] = isoDate.split("-").map(Number);
    return new Date(y, m - 1, d, HOUR, MINUTE);
};

const readShownTips = async () => {
    try {
        return JSON.parse(await getSetting("tipsShown", "{}")) || {};
    } catch {
        return {};
    }
};

let lastKey = null; // skip rescheduling when nothing changed (same city + same forecast)

/** Replace all scheduled notes with ones built from this forecast. */
export async function scheduleDailyNotes(cityName, weather) {
    if (!supported || !weather?.daily?.time?.length) return;
    const key = cityName + unitsKey() + JSON.stringify(weather.daily); // new units → new texts
    if (key === lastKey) return;

    try {
        await ensureChannel();
        await cancelMorningNotes();

        const now = Date.now();
        const { daily } = weather;

        // One note per remaining forecast morning
        const notes = [];
        daily.time.forEach((date, i) => {
            const when = morningOf(date);
            if (when.getTime() > now) notes.push({ when, ...buildDailyMessage(cityName, daily, i) });
        });

        // Mix in tips
        const shown = await readShownTips();
        const tips = pendingTips(shown, await hasHomeWidget(), now);
        TIP_SLOTS.forEach((slot, n) => {
            if (!notes[slot] || !tips[n]) return;
            notes[slot].body += `\n${tips[n].text}`;
            shown[tips[n].id] = notes[slot].when.getTime();
        });
        await setSetting("tipsShown", JSON.stringify(shown));

        // The morning after the forecast ends: a gentle "come back"
        const last = morningOf(daily.time[daily.time.length - 1]);
        notes.push({ when: new Date(last.getTime() + 24 * 3600 * 1000), ...buildComebackMessage(cityName) });

        for (const note of notes) {
            await Notifications.scheduleNotificationAsync({
                content: { title: note.title, body: note.body },
                trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: note.when, channelId: CHANNEL_ID },
            });
        }
        lastKey = key;
        console.log(`[notify] scheduled ${notes.length} notes for ${cityName}, first at ${notes[0].when.toString()}`);
    } catch (err) {
        console.warn("[notify] scheduling failed:", err.message);
    }
}

/** Forget the "nothing changed" memo, so the next call reschedules (after turning notes back on). */
export const resetScheduleMemo = () => { lastKey = null; };
