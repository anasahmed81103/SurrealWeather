import React from "react";
import { StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import GlassCard from "./GlassCard";
import PressableScale from "./PressableScale";
import { colors, fonts } from "./theme";

/* ------------------------------------------------------------------
 * OfferCard — a friendly one-time card offering a feature, with
 * "Not now" and a bright accept button. Which offer shows (and when)
 * is decided by hooks/useFirstRunOffers.js; the words live in OFFERS.
 *
 * We ask here first, so a system popup (notifications, widget) only
 * appears when the user wants it.
 * ------------------------------------------------------------------ */

export const OFFERS = {
    sound: {
        icon: "music-note-outline",
        tint: colors.accent,
        title: "Hear the weather",
        text: "Soft rain, birdsong, wind or crickets, matched to the sky — a few calm seconds whenever the weather loads.",
        hint: "Turn it on or off any time with the speaker button at the top.",
        hintIcon: "volume-high",
        accept: "Try it",
        acceptIcon: "volume-high",
    },
    // Not a feature offer: shown by hooks/useAppUpdate.js when Google Play has a newer version
    update: {
        icon: "rocket-launch-outline",
        tint: "#86EFAC",
        title: "A new version is ready",
        text: "Surreal Weather has an update on Google Play with fixes and new touches. It only takes a moment.",
        accept: "Update",
        acceptIcon: "download",
    },
    widget: {
        icon: "widgets-outline",
        tint: "#C4B5FD",
        title: "Weather on your home screen",
        text: "Add a live widget — the time, today's sky and temperature at a glance, without opening the app.",
        accept: "Add widget",
        acceptIcon: "plus",
    },
};

export default function OfferCard({ offer, onAccept, onDismiss }) {
    const o = OFFERS[offer];
    if (!o) return null;

    return (
        <GlassCard>
            <View style={styles.row}>
                <View style={[styles.badge, { backgroundColor: `${o.tint}24` }]}>
                    <MaterialCommunityIcons name={o.icon} size={26} color={o.tint} />
                </View>
                <View style={styles.textBox}>
                    <Text style={styles.title}>{o.title}</Text>
                    <Text style={styles.text}>{o.text}</Text>
                </View>
            </View>

            {o.hint && (
                <View style={styles.hint}>
                    <View style={styles.hintIcon}>
                        <MaterialCommunityIcons name={o.hintIcon} size={14} color={colors.text} />
                    </View>
                    <Text style={styles.hintText}>{o.hint}</Text>
                </View>
            )}

            <View style={styles.buttons}>
                <PressableScale onPress={onDismiss} style={styles.later}>
                    <Text style={styles.laterText}>Not now</Text>
                </PressableScale>
                <PressableScale onPress={onAccept} style={[styles.accept, { backgroundColor: o.tint }]}>
                    <MaterialCommunityIcons name={o.acceptIcon} size={16} color={colors.sheet} />
                    <Text style={styles.acceptText}>{o.accept}</Text>
                </PressableScale>
            </View>
        </GlassCard>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center" },
    badge: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
    textBox: { flex: 1, marginLeft: 14 },
    title: { fontFamily: fonts.medium, fontSize: 17, color: colors.text },
    text: { marginTop: 3, fontFamily: fonts.light, fontSize: 14, lineHeight: 19, color: colors.textSoft },
    hint: { flexDirection: "row", alignItems: "center", marginTop: 12, marginLeft: 62 },
    // Looks like the real header button, so it's easy to find
    hintIcon: {
        width: 24,
        height: 24,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(255,255,255,0.16)",
    },
    hintText: { flex: 1, marginLeft: 8, fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 17, color: colors.textSoft },
    buttons: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", marginTop: 14 },
    later: { paddingVertical: 9, paddingHorizontal: 14 },
    laterText: { fontFamily: fonts.regular, fontSize: 14, color: colors.textSoft },
    accept: {
        flexDirection: "row",
        alignItems: "center",
        marginLeft: 6,
        paddingVertical: 9,
        paddingHorizontal: 16,
        borderRadius: 20,
    },
    acceptText: { marginLeft: 6, fontFamily: fonts.medium, fontSize: 14, color: colors.sheet },
});
