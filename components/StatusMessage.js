import React from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import PressableScale from "./PressableScale";
import useLoop from "./scene/useLoop";
import { colors, fonts } from "./theme";

/* ------------------------------------------------------------------
 * StatusMessage — shown over the sky while loading, or when weather
 * couldn't be loaded (with a Retry button).
 * Loading = a slowly turning sun that breathes, with a ring rippling
 * out from it (all native driver, via useLoop).
 * ------------------------------------------------------------------ */

const RING = 96;

function LoadingSun() {
    const spin = useLoop(9000).interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
    const breathe = useLoop(2400).interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.92, 1.06, 0.92] });
    const ripple = useLoop(2400);
    const ringScale = ripple.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1.5] });
    const ringOpacity = ripple.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.6, 0] });

    return (
        <View style={styles.sunBox}>
            <Animated.View style={[styles.ring, { opacity: ringOpacity, transform: [{ scale: ringScale }] }]} />
            <Animated.View style={{ transform: [{ scale: breathe }, { rotate: spin }] }}>
                <MaterialCommunityIcons name="white-balance-sunny" size={52} color={colors.warm} />
            </Animated.View>
        </View>
    );
}

export default function StatusMessage({ status, onRetry }) {
    if (status === "error") {
        return (
            <View style={styles.center}>
                <MaterialCommunityIcons name="cloud-off-outline" size={56} color="rgba(255,255,255,0.85)" />
                <Text style={styles.title}>Couldn't load the weather</Text>
                <Text style={styles.text}>Check your internet connection and try again.</Text>
                <PressableScale style={styles.button} onPress={onRetry}>
                    <Text style={styles.buttonText}>Retry</Text>
                </PressableScale>
            </View>
        );
    }

    return (
        <View style={styles.center}>
            <LoadingSun />
            <Text style={styles.text}>Reading the sky…</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
    sunBox: { width: RING, height: RING, alignItems: "center", justifyContent: "center" },
    ring: {
        position: "absolute",
        width: RING,
        height: RING,
        borderRadius: RING / 2,
        borderWidth: 2,
        borderColor: colors.warm,
    },
    title: { marginTop: 14, fontFamily: fonts.medium, fontSize: 20, color: "#fff" },
    text: { marginTop: 8, fontFamily: fonts.regular, fontSize: 15, color: "rgba(255,255,255,0.8)", textAlign: "center" },
    button: {
        marginTop: 20,
        paddingHorizontal: 28,
        paddingVertical: 12,
        borderRadius: 24,
        backgroundColor: "rgba(255,255,255,0.18)",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.3)",
    },
    buttonText: { fontFamily: fonts.medium, fontSize: 16, color: "#fff" },
});
