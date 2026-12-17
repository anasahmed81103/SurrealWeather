import React, { useRef, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import Segmented from "../settings/Segmented";
import { SendButton } from "./QuestionInput";
import { colors, fonts } from "../theme";
import { TEXT_LIMIT } from "../../utils/hubQuestions";
import uuid from "../../utils/uuid";

/* ------------------------------------------------------------------
 * ComposeBox — "Write to us": a topic (becomes the hub subject) and a
 * message. `onSend(subject, message, requestId)` returns a promise.
 * The request id is kept across retries and renewed after a success,
 * so a retry never creates a second conversation in the hub Inbox.
 * ------------------------------------------------------------------ */

const TOPICS = [
    { value: "Idea", label: "💡 Idea" },
    { value: "Problem", label: "🐞 Problem" },
    { value: "Other", label: "💬 Other" },
];

const HINTS = {
    Idea: "A feature, a city skyline, a sound you'd love…",
    Problem: "What happened, and what were you doing?",
    Other: "Anything at all — we read every message.",
};

export default function ComposeBox({ onSend }) {
    const [topic, setTopic] = useState("Idea");
    const [message, setMessage] = useState("");
    const [state, setState] = useState("idle"); // idle | busy | sent | failed
    const requestId = useRef(uuid());

    const send = async () => {
        setState("busy");
        try {
            await onSend(topic, message.trim(), requestId.current);
            requestId.current = uuid(); // next message is a new request
            setMessage("");
            setState("sent");
        } catch (err) {
            console.log("[hub] feedback failed:", err.message);
            setState("failed");
        }
    };

    return (
        <View>
            <Segmented options={TOPICS} value={topic} onChange={setTopic} />
            <TextInput
                style={styles.input}
                value={message}
                onChangeText={(t) => {
                    setMessage(t);
                    if (state === "sent" || state === "failed") setState("idle");
                }}
                placeholder={HINTS[topic]}
                placeholderTextColor={colors.textFaint}
                multiline
                maxLength={TEXT_LIMIT * 2}
                selectionColor={colors.accent}
            />
            <View style={styles.row}>
                <Text style={[styles.note, state === "failed" && styles.error]}>
                    {state === "sent"
                        ? "Thank you! We'll reply here 💙"
                        : state === "failed"
                          ? "Couldn't send — check your connection and try again."
                          : "Replies from the team show up below."}
                </Text>
                <SendButton onPress={send} disabled={!message.trim()} busy={state === "busy"} />
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    input: {
        marginTop: 12,
        minHeight: 96,
        maxHeight: 180,
        padding: 12,
        borderRadius: 14,
        textAlignVertical: "top",
        fontFamily: fonts.regular,
        fontSize: 15,
        color: colors.text,
        backgroundColor: "rgba(255,255,255,0.08)",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.12)",
    },
    row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 10 },
    note: { flex: 1, marginRight: 10, fontFamily: fonts.light, fontSize: 12.5, color: colors.textFaint },
    error: { fontFamily: fonts.regular, color: colors.danger },
});
