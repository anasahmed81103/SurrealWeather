import React from "react";
import { StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import GlassCard from "../GlassCard";
import PressableScale from "../PressableScale";
import QuestionInput from "./QuestionInput";
import { colors, fonts } from "../theme";

/* ------------------------------------------------------------------
 * QuestionCard — one Feedback Hub question as a card in the forecast
 * list (same look as OfferCard). Answering sends it; "Not now" only
 * hides the card — the question stays in Settings → Feedback.
 * The screen shows it only when no OfferCard is showing (one card at a time).
 * ------------------------------------------------------------------ */

const TINT = "#F9A8D4"; // soft pink — different from the sound / widget offers

export default function QuestionCard({ question, onAnswer, onDismiss }) {
    return (
        <GlassCard>
            <View style={styles.row}>
                <View style={styles.badge}>
                    <MaterialCommunityIcons name="message-question-outline" size={24} color={TINT} />
                </View>
                <View style={styles.textBox}>
                    <Text style={styles.kicker}>A QUICK QUESTION</Text>
                    <Text style={styles.title}>{question.title}</Text>
                    {question.description ? <Text style={styles.text}>{question.description}</Text> : null}
                </View>
            </View>

            <View style={styles.answer}>
                <QuestionInput question={question} onSubmit={onAnswer} />
            </View>

            <PressableScale onPress={onDismiss} style={styles.later}>
                <Text style={styles.laterText}>Not now</Text>
            </PressableScale>
        </GlassCard>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "flex-start" },
    badge: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: `${TINT}24`,
    },
    textBox: { flex: 1, marginLeft: 14 },
    kicker: { fontFamily: fonts.medium, fontSize: 11, letterSpacing: 1.2, color: TINT },
    title: { marginTop: 3, fontFamily: fonts.medium, fontSize: 17, lineHeight: 22, color: colors.text },
    text: { marginTop: 3, fontFamily: fonts.light, fontSize: 14, lineHeight: 19, color: colors.textSoft },
    answer: { marginLeft: 58 },
    later: { alignSelf: "flex-start", marginLeft: 50, marginTop: 4, paddingVertical: 8, paddingHorizontal: 8 },
    laterText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textSoft },
});
