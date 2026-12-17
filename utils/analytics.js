import { getSetting, setSetting } from "../db/citiesDb";
import * as firebase from "../services/firebase";

/* ------------------------------------------------------------------
 * analytics — what the app reports to Google Analytics (via Firebase),
 * and the user's "Usage stats" switch (ON by default, Settings turns it off).
 *
 * Never sent: coordinates, city names, anything typed. Only what was
 * tapped / seen, plus Firebase's own basics (device, country, app version).
 *
 * Events (snake_case, GA4 limits: name ≤ 40 chars, string/number params):
 *   screen_view         weather | city_picker | settings | share | climate_outlook | feedback | more_apps
 *   weather_view        { sky, phase, home }          a city's weather was shown
 *   city_switch / city_add / city_remove / city_make_home
 *   refresh                                            pull-to-refresh
 *   sound_toggle        { value: on|off, from }        from: header | settings | offer | nudge
 *   units_change        { kind: temp|wind, value }
 *   morning_note_toggle { value }
 *   share_open          { from: header|hero }
 *   share_image         { format: story|post, ok }
 *   outlook_open
 *   offer_accept / offer_dismiss { offer: sound|widget }
 *   sound_nudge_never
 *   widget_pin_request  { from: settings|offer }
 *   widget_added / widget_removed / widget_resized { widget }
 *   widget_active       { widget }   at most once a day per widget type
 *   notification_open
 *   hub_answer          { kind }      a Feedback Hub question was answered (card or sheet)
 *   hub_card_dismiss                  "Not now" on the question card
 *   feedback_sent                     "Write to us" message sent
 *   more_app_open       { app, from } tapped one of ShahKings' other apps (from: home / settings)
 *   weather_alerts_toggle { value }   Settings "Rain & storm alerts" switch: on / off
 *   app_update          { choice }    "A new version" card: update / later
 * User properties: sound, units_temp, morning_note.
 *
 * Settings are read once before the first event, so an opted-out user
 * sends nothing — not even at startup.
 * ------------------------------------------------------------------ */

let enabled = true;
const loaded = getSetting("analytics", "on")
    .then((value) => {
        enabled = value !== "off";
        if (!enabled) firebase.setCollection(false);
        console.log("[analytics] usage stats", enabled ? "on" : "off");
    })
    .catch((err) => console.warn("[analytics] couldn't read setting:", err.message));

export const isAvailable = firebase.available;

export async function isEnabled() {
    await loaded;
    return enabled;
}

export async function setEnabled(next) {
    await loaded;
    enabled = next;
    firebase.setCollection(next);
    console.log("[analytics] usage stats", next ? "on" : "off");
    await setSetting("analytics", next ? "on" : "off").catch((err) =>
        console.warn("[analytics] couldn't save setting:", err.message)
    );
}

// Returns a promise only so short-lived callers (the widget task) can wait for it
export function track(name, params) {
    return loaded.then(() => {
        if (!enabled) return;
        console.log("[analytics]", name, params ?? "");
        firebase.sendEvent(name, params);
    });
}

export function trackScreen(screen) {
    loaded.then(() => {
        if (!enabled) return;
        console.log("[analytics] screen", screen);
        firebase.sendScreen(screen);
    });
}

export function setUserProperty(name, value) {
    loaded.then(() => enabled && firebase.sendUserProperty(name, String(value)));
}

// Non-fatal errors worth seeing in Crashlytics (e.g. a share picture that failed)
export function reportError(err, tag) {
    loaded.then(() => enabled && firebase.sendError(err, tag));
}

// Widgets refresh every 30 min — report each widget type at most once a day,
// so we can count widget users without a flood of events.
export async function trackWidgetDaily(widget) {
    const today = new Date().toISOString().slice(0, 10);
    const key = `widgetPing:${widget}`;
    try {
        if ((await getSetting(key, "")) === today) return;
        await setSetting(key, today);
        track("widget_active", { widget });
    } catch (err) {
        console.warn("[analytics] widget ping failed:", err.message);
    }
}
