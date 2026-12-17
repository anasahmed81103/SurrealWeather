import React, { useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import PressableScale from "../PressableScale";
import { colors, fonts } from "../theme";
import { kindOf, optionsOf, ratingMax, TEXT_LIMIT } from "../../utils/hubQuestions";
import uuid from "../../utils/uuid";

/* ------------------------------------------------------------------
 * QuestionInput — the answer controls for one hub question:
 *   rating          → a row of stars, then Send
 *   yesno           → "Yes" / "No" (sends straight away)
 *   single / multi  → option pills (pick one / several), then Send
 *   text / longtext → a text box (long text: taller, longer), then Send
 * `onSubmit(value, requestId)` must return a promise (throws on failure).
 * The request id stays the same across retries of one answer, so the hub
 * never counts it twice. Shows "Sending…" / "Couldn't send" itself.
 * ------------------------------------------------------------------ */

export default function QuestionInput({ question, onSubmit }) {
    const kind = kindOf(question);
    const isText = kind === "text" || kind === "longtext";
    const [value, setValue] = useState(isText ? "" : kind === "multi" ? [] : null);
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);
    const requestId = useRef(uuid());

    const submit = async (answer) => {
        if (busy) return;
        setBusy(true);
        setFailed(false);
        try {
            await onSubmit(answer, requestId.current);
        } catch (err) {
            console.log("[hub] answer failed:", err.message);
            setFailed(true);
            setBusy(false); // on success the question disappears, so no reset needed
        }
    };

    const status = failed ? <Text style={styles.error}>Couldn't send — check your connection and try again.</Text> : null;

    if (kind === "yesno") {
        return (
            <View>
                <View style={styles.row}>
                    {[
                        ["Yes", true, "thumb-up-outline"],
                        ["No", false, "thumb-down-outline"],
                    ].map(([label, answer, icon]) => (
                        <PressableScale key={label} style={styles.choice} onPress={() => submit(answer)} scaleTo={0.94}>
                            <MaterialCommunityIcons name={icon} size={18} color={colors.text} />
                            <Text style={styles.choiceText}>{label}</Text>
                        </PressableScale>
                    ))}
                    {busy && <ActivityIndicator color={colors.accent} style={styles.spinner} />}
                </View>
                {status}
            </View>
        );
    }

    const ready = isText ? value.trim().length > 0 : kind === "multi" ? value.length > 0 : value != null;
    const send = () => submit(isText ? value.trim() : value);
    const toggle = (v) => setValue((old) => (old.includes(v) ? old.filter((x) => x !== v) : [...old, v]));

    return (
        <View>
            {kind === "single" || kind === "multi" ? (
                <View style={styles.row}>
                    {optionsOf(question).map((o) => {
                        const on = kind === "multi" ? value.includes(o.value) : value === o.value;
                        return (
                            <PressableScale
                                key={String(o.value)}
                                onPress={() => (kind === "multi" ? toggle(o.value) : setValue(o.value))}
                                style={[styles.option, on && styles.optionOn]}
                                scaleTo={0.94}
                            >
                                {kind === "multi" && (
                                    <MaterialCommunityIcons
                                        name={on ? "checkbox-marked" : "checkbox-blank-outline"}
                                        size={16}
                                        color={on ? colors.sheet : colors.textSoft}
                                        style={styles.optionIcon}
                                    />
                                )}
                                <Text style={[styles.optionText, on && styles.optionTextOn]}>{o.label}</Text>
                            </PressableScale>
                        );
                    })}
                </View>
            ) : kind === "rating" ? (
                <View style={styles.row}>
                    {Array.from({ length: ratingMax(question) }, (_, i) => i + 1).map((n) => (
                        <PressableScale key={n} onPress={() => setValue(n)} hitSlop={4} scaleTo={0.8} style={styles.star}>
                            <MaterialCommunityIcons
                                name={value >= n ? "star" : "star-outline"}
                                size={32}
                                color={value >= n ? colors.warm : colors.textFaint}
                            />
                        </PressableScale>
                    ))}
                </View>
            ) : (
                <TextInput
                    style={[styles.input, kind === "longtext" && styles.inputLong]}
                    value={value}
                    onChangeText={setValue}
                    placeholder="Type your answer…"
                    placeholderTextColor={colors.textFaint}
                    multiline
                    maxLength={kind === "longtext" ? TEXT_LIMIT * 2 : TEXT_LIMIT}
                    selectionColor={colors.accent}
                />
            )}
            <View style={styles.sendRow}>
                {status ?? <View />}
                <SendButton onPress={send} disabled={!ready} busy={busy} />
            </View>
        </View>
    );
}

export function SendButton({ onPress, disabled, busy, label = "Send" }) {
    return (
        <PressableScale onPress={disabled || busy ? undefined : onPress} style={[styles.send, disabled && styles.sendOff]} scaleTo={0.94}>
            {busy ? (
                <ActivityIndicator size="small" color={colors.sheet} />
            ) : (
                <>
                    <MaterialCommunityIcons name="send" size={15} color={colors.sheet} />
                    <Text style={styles.sendText}>{label}</Text>
                </>
            )}
        </PressableScale>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", marginTop: 10 },
    star: { marginRight: 6 },
    choice: {
        flexDirection: "row",
        alignItems: "center",
        marginRight: 10,
        paddingVertical: 9,
        paddingHorizontal: 18,
        borderRadius: 20,
        backgroundColor: "rgba(255,255,255,0.12)",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.18)",
    },
    choiceText: { marginLeft: 7, fontFamily: fonts.medium, fontSize: 15, color: colors.text },
    spinner: { marginLeft: 4 },
    input: {
        marginTop: 10,
        minHeight: 76,
        maxHeight: 160,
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
    inputLong: { minHeight: 120, maxHeight: 220 },
    option: {
        flexDirection: "row",
        alignItems: "center",
        marginRight: 8,
        marginBottom: 8,
        paddingVertical: 8,
        paddingHorizontal: 14,
        borderRadius: 18,
        backgroundColor: "rgba(255,255,255,0.1)",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.16)",
    },
    optionOn: { backgroundColor: colors.accent, borderColor: colors.accent },
    optionIcon: { marginRight: 6 },
    optionText: { fontFamily: fonts.regular, fontSize: 14, color: colors.text },
    optionTextOn: { fontFamily: fonts.medium, color: colors.sheet },
    sendRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 10 },
    send: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        minWidth: 92,
        height: 38,
        paddingHorizontal: 16,
        borderRadius: 19,
        backgroundColor: colors.accent,
    },
    sendOff: { opacity: 0.4 },
    sendText: { marginLeft: 6, fontFamily: fonts.medium, fontSize: 14, color: colors.sheet },
    error: { flex: 1, marginRight: 10, fontFamily: fonts.regular, fontSize: 12.5, color: colors.danger },
});
