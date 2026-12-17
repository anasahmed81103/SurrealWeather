import { useEffect, useRef, useState } from "react";
import { AppState, Platform, ToastAndroid } from "react-native";
import * as hubStore from "../services/feedbackHub";
import { openQuestions, shownAnswer } from "../utils/hubQuestions";
import { track } from "../utils/analytics";

/* ------------------------------------------------------------------
 * useFeedbackHub — the app's view of the ShahKings Feedback Hub.
 *
 * Shows the saved state at once, then syncs a moment after start (so it
 * never competes with the weather loading) and again when the app comes
 * back to the front — at most once per SYNC_GAP_MS. No polling.
 * Sync failures are only logged: the Feedback screen still works offline
 * with what's saved, and sending shows its own error.
 *
 * Returns { available, questions, cardQuestion, inbox, unread,
 *           answer(q, value, requestId), send(subject, msg, requestId),
 *           dismiss(q), markRead() }.
 * ------------------------------------------------------------------ */

const FIRST_SYNC_DELAY_MS = 2500;
const SYNC_GAP_MS = 5 * 60 * 1000;

export default function useFeedbackHub() {
    const [hub, setHub] = useState(null);
    const syncing = useRef(false);

    const sync = async () => {
        if (!hubStore.hubAvailable || syncing.current) return;
        syncing.current = true;
        try {
            setHub(await hubStore.syncHub());
        } catch (err) {
            console.log("[hub] sync failed (will retry on next open):", err.message);
        } finally {
            syncing.current = false;
        }
    };

    useEffect(() => {
        if (!hubStore.hubAvailable) return;
        hubStore.loadHub().then(setHub);
        const timer = setTimeout(sync, FIRST_SYNC_DELAY_MS);
        const sub = AppState.addEventListener("change", async (state) => {
            if (state !== "active") return;
            const saved = await hubStore.loadHub();
            if (Date.now() - saved.lastSync > SYNC_GAP_MS) sync();
        });
        return () => {
            clearTimeout(timer);
            sub.remove();
        };
    }, []);

    const questions = openQuestions(hub);

    return {
        available: hubStore.hubAvailable,
        questions,
        // The list card shows one question the user hasn't waved away
        cardQuestion: questions.find((q) => !hub?.dismissed?.[q.id]) ?? null,
        inbox: hub?.inbox ?? [],
        unread: (hub?.inbox ?? []).filter((c) => c.unread).length,
        answer: async (question, value, requestId) => {
            setHub(await hubStore.answerQuestion(question, value, shownAnswer(question, value), requestId));
            track("hub_answer", { kind: String(question.answerType ?? "") });
            // The question disappears once answered, so say thanks where it was (card or sheet)
            if (Platform.OS === "android") ToastAndroid.show("Thank you for your answer! 💙", ToastAndroid.SHORT);
        },
        send: async (subject, message, requestId) => {
            setHub(await hubStore.sendMessage(subject, message, requestId));
            track("feedback_sent");
        },
        dismiss: async (question) => {
            setHub(await hubStore.dismissQuestion(question.id));
            track("hub_card_dismiss");
        },
        markRead: async () => setHub(await hubStore.markAllRead()),
    };
}
