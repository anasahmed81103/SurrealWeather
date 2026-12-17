import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import Constants from "expo-constants";
import * as api from "./feedbackHubApi";
import { getSetting, setSetting } from "../db/citiesDb";
import uuid from "../utils/uuid";

/* ------------------------------------------------------------------
 * feedbackHub — everything the app keeps for the ShahKings Feedback Hub.
 *
 *   Secure store (Android Keystore): the install's `userGuid` and the hub
 *     `token` (returned only once at registration, so saved immediately).
 *   SQLite setting "hub" (JSON): sync cursor, the latest questions, which
 *     ones were answered / dismissed as a card, and a small local inbox:
 *     what the user sent + the team's replies, per conversation.
 *
 * Registration happens lazily on the first call that needs a token. A 401
 * means the token is gone on the server → register again once and retry.
 * Web has no secure store, so the hub is Android/iOS only (`hubAvailable`).
 * Every function logs with [hub] and throws on failure; callers decide
 * what to show (nothing crashes or hangs: http.js has timeouts).
 * ------------------------------------------------------------------ */

export const hubAvailable = Platform.OS === "android" || Platform.OS === "ios";

const MAX_SYNC_PAGES = 5; // safety cap when the server says hasMore

/* ---------- token ---------- */

async function registerInstall() {
    let userGuid = await SecureStore.getItemAsync("hubUserGuid");
    if (!userGuid) {
        userGuid = uuid();
        await SecureStore.setItemAsync("hubUserGuid", userGuid);
    }
    const intl = Intl.DateTimeFormat().resolvedOptions();
    const res = await api.register({
        userGuid,
        platform: Platform.OS,
        appVersion: Constants.expoConfig?.version ?? "unknown",
        locale: intl.locale || "en-US",
        timezone: intl.timeZone || "UTC",
    });
    if (!res?.token) throw new Error("register returned no token");
    await SecureStore.setItemAsync("hubToken", res.token);
    console.log("[hub] registered install", res.installationId);
    return res.token;
}

// One registration at a time: the startup sync and the main page's app list may
// both need a token at once on a fresh install — they share the same request.
let registering = null;
function registerOnce() {
    if (!registering) registering = registerInstall().finally(() => (registering = null));
    return registering;
}

// Runs `call(token)`; registers first if needed, and once more if the token was rejected
async function withToken(call) {
    let token = await SecureStore.getItemAsync("hubToken");
    if (!token) token = await registerOnce();
    try {
        return await call(token);
    } catch (err) {
        if (err.status !== 401) throw err;
        console.log("[hub] token rejected — registering again");
        await SecureStore.deleteItemAsync("hubToken");
        return call(await registerOnce());
    }
}

/* ---------- local state ---------- */

const EMPTY = { cursor: "0", questions: [], answered: {}, dismissed: {}, inbox: [], lastSync: 0 };

export async function loadHub() {
    try {
        return { ...EMPTY, ...JSON.parse(await getSetting("hub", "{}")) };
    } catch {
        return { ...EMPTY };
    }
}

async function saveHub(hub) {
    await setSetting("hub", JSON.stringify(hub));
    return hub;
}

// Adds a message to its conversation (creating it), newest conversation first
function addToInbox(hub, conversationId, subject, message) {
    const inbox = hub.inbox.filter((c) => c.conversationId !== conversationId);
    const old = hub.inbox.find((c) => c.conversationId === conversationId);
    const convo = old ?? { conversationId, subject, messages: [], unread: false };
    if (convo.messages.some((m) => m.id === message.id)) return hub; // already have it (re-sync)
    const updated = {
        ...convo,
        subject: convo.subject || subject,
        messages: [...convo.messages, message],
        unread: convo.unread || message.from === "team",
    };
    return { ...hub, inbox: [updated, ...inbox] };
}

/* ---------- actions ---------- */

// Fetch new questions + team replies (on app open / resume)
export async function syncHub() {
    const start = (await loadHub()).cursor || "0";
    let after = start;
    const questions = [];
    const replies = [];
    for (let page = 0; page < MAX_SYNC_PAGES; page++) {
        const res = await withToken((t) => api.sync(t, after));
        questions.push(...(res?.questions ?? []));
        replies.push(...(res?.replies ?? []));
        after = res?.nextCursor ?? after;
        if (!res?.hasMore) break;
    }

    // Re-read now (an answer may have been saved while we were online), then merge
    let hub = await loadHub();
    // A full sync (after=0) gives the whole active list; later ones may only
    // bring new/changed questions, so merge by id instead of replacing.
    const byId = Object.fromEntries((start === "0" ? [] : hub.questions).map((q) => [q.id, q]));
    for (const q of questions) byId[q.id] = q;
    hub = { ...hub, questions: Object.values(byId) };
    for (const r of replies) {
        if (r.senderType === "user") continue; // our own messages are already in the inbox
        hub = addToInbox(hub, r.conversationId, "", { id: r.id, from: "team", body: r.body, at: r.createdAt });
    }
    hub = { ...hub, cursor: after, lastSync: Date.now() };
    console.log("[hub] synced", { questions: hub.questions.length, conversations: hub.inbox.length, cursor: after });
    return saveHub(hub);
}

// `answer` is already in the hub's format (number / boolean / string); `shown` is the readable version
export async function answerQuestion(question, answer, shown, clientRequestId) {
    const res = await withToken((t) => api.sendAnswer(t, { questionId: question.id, answer, clientRequestId }));
    let hub = await loadHub();
    hub = { ...hub, answered: { ...hub.answered, [question.id]: true } };
    if (res?.conversationId) {
        hub = addToInbox(hub, res.conversationId, question.title, {
            id: res.answerId ?? clientRequestId,
            from: "me",
            body: shown,
            at: new Date().toISOString(),
        });
    }
    console.log("[hub] answered", question.id);
    return saveHub(hub);
}

export async function sendMessage(subject, message, clientRequestId) {
    const res = await withToken((t) => api.sendFeedback(t, { subject, message, clientRequestId }));
    let hub = await loadHub();
    hub = addToInbox(hub, res?.conversationId ?? clientRequestId, subject, {
        id: res?.messageId ?? clientRequestId,
        from: "me",
        body: message,
        at: new Date().toISOString(),
    });
    console.log("[hub] feedback sent");
    return saveHub(hub);
}

// "Not now" on the list card: the question stays in Settings → Feedback
export async function dismissQuestion(questionId) {
    const hub = await loadHub();
    return saveHub({ ...hub, dismissed: { ...hub.dismissed, [questionId]: true } });
}

export async function markAllRead() {
    const hub = await loadHub();
    return saveHub({ ...hub, inbox: hub.inbox.map((c) => ({ ...c, unread: false })) });
}

export async function loadPromotions() {
    const res = await withToken((t) => api.getPromotions(t));
    return (res?.items ?? []).filter((p) => p?.name && p?.storeUrl);
}
