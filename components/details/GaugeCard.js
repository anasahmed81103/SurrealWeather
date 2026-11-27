import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import GlassCard from "../GlassCard";
import { colors, fonts } from "../theme";

/* ------------------------------------------------------------------
 * GaugeCard — a value with a coloured scale bar and a marker showing
 * where it sits on that scale. Used for humidity and UV.
 *
 *  fraction: 0–1 position of the marker
 *  scale:    gradient colours, low → high
 *
 * The marker glides from the start of the bar to its value once the bar
 * has been measured (translateX on the native driver, so it stays smooth).
 * ------------------------------------------------------------------ */

export default function GaugeCard({ title, icon, value, unit, note, fraction, scale, style }) {
    const f = Math.min(1, Math.max(0, fraction));
    const [barWidth, setBarWidth] = useState(0);
    const glide = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        if (!barWidth) return;
        Animated.timing(glide, {
            toValue: f * barWidth,
            duration: 1100,
            delay: 350,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
        }).start();
    }, [barWidth, f]);

    return (
        <GlassCard title={title} icon={icon} style={style}>
            <Text style={styles.value}>
                {value}
                {!!unit && <Text style={styles.unit}>{unit}</Text>}
            </Text>
            <Text style={styles.note}>{note}</Text>

            <View style={styles.bar} onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}>
                <LinearGradient colors={scale} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.gradient} />
                <Animated.View style={[styles.marker, { transform: [{ translateX: glide }] }]} />
            </View>
        </GlassCard>
    );
}

const styles = StyleSheet.create({
    value: { fontFamily: fonts.regular, fontSize: 26, color: colors.text },
    unit: { fontFamily: fonts.regular, fontSize: 14, color: colors.textSoft },
    note: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.textSoft },
    bar: { marginTop: 12, height: 6, justifyContent: "center" },
    gradient: { height: 4, borderRadius: 2, opacity: 0.9 },
    marker: {
        position: "absolute",
        left: 0,
        width: 12,
        height: 12,
        marginLeft: -6,
        borderRadius: 6,
        backgroundColor: "#FFFFFF",
        borderWidth: 2,
        borderColor: "rgba(12,20,38,0.6)",
    },
});
