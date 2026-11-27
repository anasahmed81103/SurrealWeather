import React from "react";
import { StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import PressableScale from "./PressableScale";
import GlassCard from "./GlassCard";
import { colors, fonts } from "./theme";

/* ------------------------------------------------------------------
 * DailyNotePrompt — a friendly card offering the 7:30 AM forecast
 * notification. Shown once, until the user picks "Turn on" or "Not now"
 * (the bell in the header can still change it later).
 * We ask here first, so the system popup only appears when they want it.
 * ------------------------------------------------------------------ */

export default function DailyNotePrompt({ onEnable, onDismiss }) {
    return (
        <GlassCard>
            <View style={styles.row}>
                <View style={styles.badge}>
                    <MaterialCommunityIcons name="weather-sunset-up" size={26} color={colors.warm} />
                </View>
                <View style={styles.textBox}>
                    <Text style={styles.title}>Your sky, every morning</Text>
                    <Text style={styles.text}>
                        One gentle note at 7:30 with today's weather — rain, heat or a perfect day out.
                    </Text>
                </View>
            </View>

            <View style={styles.buttons}>
                <PressableScale onPress={onDismiss} style={styles.later}>
                    <Text style={styles.laterText}>Not now</Text>
                </PressableScale>
                <PressableScale onPress={onEnable} style={styles.enable}>
                    <MaterialCommunityIcons name="bell-ring-outline" size={16} color={colors.sheet} />
                    <Text style={styles.enableText}>Turn on</Text>
                </PressableScale>
            </View>
        </GlassCard>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center" },
    badge: {
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(252, 211, 77, 0.14)",
    },
    textBox: { flex: 1, marginLeft: 14 },
    title: { fontFamily: fonts.medium, fontSize: 17, color: colors.text },
    text: { marginTop: 3, fontFamily: fonts.light, fontSize: 14, lineHeight: 19, color: colors.textSoft },
    buttons: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", marginTop: 14 },
    later: { paddingVertical: 9, paddingHorizontal: 14 },
    laterText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textSoft },
    enable: {
        flexDirection: "row",
        alignItems: "center",
        marginLeft: 6,
        paddingVertical: 9,
        paddingHorizontal: 16,
        borderRadius: 20,
        backgroundColor: colors.accent,
    },
    enableText: { marginLeft: 6, fontFamily: fonts.medium, fontSize: 14, color: colors.sheet },
});
