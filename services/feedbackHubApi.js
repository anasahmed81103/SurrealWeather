import { requestJson } from "./http";

/* ------------------------------------------------------------------
 * feedbackHubApi — ShahKings Feedback Hub (feed.shahkings.com/api/v1).
 * Plain API calls only; the token, cursor and local inbox are handled by
 * services/feedbackHub.js. Guide: ../feedback-hub-integration.md (outside repo).
 *
 *   register()        → { installationId, token }   token is returned ONCE
 *   sync(token, after)→ { questions, replies, nextCursor, hasMore? }
 *   sendAnswer(...)   → { answerId, conversationId }
 *   sendFeedback(...) → { conversationId, messageId }
 *   getPromotions()   → { items: [{ appId, name, storeUrl, iconUrl, imageUrl, text }] }
 *
 * The client key is a public client id (it ships inside the app, like the
 * Firebase key) — the per-install token is what authorises everything else.
 * ------------------------------------------------------------------ */

const BASE = "https://feed.shahkings.com/api/v1";
const APP_ID = "af481ea8-5605-48dc-86ca-298a1ce8625a";
const CLIENT_KEY = "fh_86TUlvmIxKHQnXhgzh-Znudhkew2v0AN";

const auth = (token) => ({ Authorization: `Bearer ${token}` });

export function register({ userGuid, platform, appVersion, locale, timezone }) {
    return requestJson(`${BASE}/installations/register`, {
        method: "POST",
        body: { appId: APP_ID, clientKey: CLIENT_KEY, userGuid, platform, appVersion, locale, timezone },
    });
}

export function sync(token, after = "0") {
    return requestJson(`${BASE}/sync?after=${encodeURIComponent(after)}`, { headers: auth(token) });
}

export function sendAnswer(token, { questionId, answer, clientRequestId }) {
    return requestJson(`${BASE}/answers`, {
        method: "POST",
        headers: auth(token),
        body: { questionId, answer, clientRequestId },
    });
}

export function sendFeedback(token, { subject, message, clientRequestId }) {
    return requestJson(`${BASE}/conversations`, {
        method: "POST",
        headers: auth(token),
        body: { subject, message, clientRequestId },
    });
}

export function getPromotions(token) {
    return requestJson(`${BASE}/promotions`, { headers: auth(token) });
}
