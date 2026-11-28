import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import PressableScale from "./PressableScale";
import { colors, fonts } from "./theme";

/* ------------------------------------------------------------------
 * SoundNudge — a small bubble under the 🔊 header button, now and then
 * while sound is off: "Hear the rain?" [No thanks] [Play].
 * Which line it says depends on the weather (`ambience` key).
 *
 * Slides in a moment after the screen settles; if ignored it slips away
 * by itself after SHOW_MS (asks again some other day). "No thanks" →
 * never again. Opacity + transform only (native driver).
 *
 *   arrowRight: px from the bubble's right edge to the 🔊 button's centre
 * ------------------------------------------------------------------ */

const DELAY_MS = 2500;
const SHOW_MS = 10000;

// Ambient sound → the invitation (utils/ambience.js keys)
const LINES = {
    rain_light: "Hear the rain?",
    rain_heavy: "Hear the rain?",
    storm: "Hear the storm?",
    wind: "Hear the wind?",
    birds: "Hear the birds?",
    crickets: "Hear the night?",
};

export default function SoundNudge({ ambienceKey, arrowRight, onPlay, onNever, onTimeout }) {
    const show = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const slide = (toValue, delay) =>
            Animated.timing(show, { toValue, delay, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true });
        slide(1, DELAY_MS).start();
        const timer = setTimeout(() => slide(0, 0).start(({ finished }) => finished && onTimeout()), DELAY_MS + SHOW_MS);
        return () => clearTimeout(timer);
    }, []);

    const translateY = show.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] });
    const scale = show.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] });

    return (
        <Animated.View style={[styles.bubble, { opacity: show, transform: [{ translateY }, { scale }] }]}>
            <View style={[styles.arrow, { right: arrowRight - 7 }]} />
            <View style={styles.row}>
                <MaterialCommunityIcons name="headphones" size={18} color={colors.accent} />
                <Text style={styles.text}>{LINES[ambienceKey] || "Hear the weather?"}</Text>
            </View>
            <View style={styles.buttons}>
                <PressableScale onPress={onNever} style={styles.never}>
                    <Text style={styles.neverText}>No thanks</Text>
                </PressableScale>
                <PressableScale onPress={onPlay} style={styles.play}>
                    <MaterialCommunityIcons name="play" size={15} color={colors.sheet} />
                    <Text style={styles.playText}>Play</Text>
                </PressableScale>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    bubble: {
        position: "absolute",
        width: 230,
        padding: 12,
        borderRadius: 18,
        backgroundColor: "rgba(17,26,46,0.94)",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.16)",
        elevation: 6,
    },
    // A small rotated square peeking out of the top edge = the pointer
    arrow: {
        position: "absolute",
        top: -7,
        width: 14,
        height: 14,
        transform: [{ rotate: "45deg" }],
        backgroundColor: "rgba(17,26,46,0.94)",
        borderLeftWidth: 1,
        borderTopWidth: 1,
        borderColor: "rgba(255,255,255,0.16)",
    },
    row: { flexDirection: "row", alignItems: "center" },
    text: { marginLeft: 8, fontFamily: fonts.medium, fontSize: 15, color: colors.text },
    buttons: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", marginTop: 10 },
    never: { paddingVertical: 6, paddingHorizontal: 10 },
    neverText: { fontFamily: fonts.regular, fontSize: 13, color: colors.textSoft },
    play: {
        flexDirection: "row",
        alignItems: "center",
        marginLeft: 4,
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: 16,
        backgroundColor: colors.accent,
    },
    playText: { marginLeft: 4, fontFamily: fonts.medium, fontSize: 13, color: colors.sheet },
});
