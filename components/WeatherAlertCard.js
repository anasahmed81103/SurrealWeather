import React from "react";
import { StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import GlassCard from "./GlassCard";
import { colors, fonts } from "./theme";
import { KINDS, cardText } from "../utils/weatherAlerts";

/* ------------------------------------------------------------------
 * WeatherAlertCard — on-screen heads-up under the hero when rain, snow
 * or a storm starts within SHOW_WITHIN_MS (or is happening now), with
 * how long it should last. Pure UI: `event` comes from nextEvent()
 * (utils/weatherAlerts.js), worked out in the screen from the forecast
 * already on screen — works for every city, not only home.
 * ------------------------------------------------------------------ */

export const SHOW_WITHIN_MS = 6 * 3600 * 1000;

export default function WeatherAlertCard({ event }) {
    const k = KINDS[event.kind];
    const { title, body } = cardText(event);
    return (
        <GlassCard style={{ borderColor: `${k.tint}88` }}>
            <View style={styles.row}>
                <View style={[styles.badge, { backgroundColor: `${k.tint}26` }]}>
                    <MaterialCommunityIcons name={k.icon} size={28} color={k.tint} />
                </View>
                <View style={styles.texts}>
                    <Text style={[styles.kicker, { color: k.tint }]}>{event.ongoing ? "HAPPENING NOW" : "HEADS UP"}</Text>
                    <Text style={styles.title}>{title}</Text>
                    <Text style={styles.body}>{body}</Text>
                </View>
            </View>
        </GlassCard>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center" },
    badge: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
    texts: { flex: 1, marginLeft: 14 },
    kicker: { fontFamily: fonts.medium, fontSize: 11, letterSpacing: 1.2, marginBottom: 2 },
    title: { fontFamily: fonts.medium, fontSize: 17, color: colors.text },
    body: { marginTop: 3, fontFamily: fonts.regular, fontSize: 13.5, lineHeight: 19, color: colors.textSoft },
});
