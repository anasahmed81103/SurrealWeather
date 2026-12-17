import React, { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import useLoop from "./scene/useLoop";
import { colors, fonts } from "./theme";

/* ------------------------------------------------------------------
 * AttentionCard — wraps a card that must be noticed (the "new version"
 * OfferCard): every few seconds it hops, a band of light sweeps across
 * it, its border glows in `tint`, and a "NEW" badge pulses in the corner.
 *
 * Everything runs off ONE useLoop (0 → 1 every CYCLE_MS) on the native
 * driver — transform / opacity only — so it costs no JS work per frame.
 * Phones with "Remove animations / Reduce motion" on get the card still
 * (border + badge, no movement).
 *
 * Overlays stop 12 px above the bottom: GlassCard's marginBottom.
 * ------------------------------------------------------------------ */

const CYCLE_MS = 3600;
const RADIUS = 24; // GlassCard's corner radius
const CARD_GAP = 12; // GlassCard's marginBottom

export default function AttentionCard({ tint = colors.accent, label = "NEW", children }) {
    const [calm, setCalm] = useState(false);
    useEffect(() => {
        AccessibilityInfo.isReduceMotionEnabled().then(setCalm).catch(() => {});
    }, []);

    if (calm) {
        return (
            <View>
                {children}
                <View pointerEvents="none" style={[styles.border, { borderColor: tint }]} />
                <Badge tint={tint} label={label} />
            </View>
        );
    }
    return <Moving tint={tint} label={label}>{children}</Moving>;
}

// Split out so the loop only exists when motion is allowed
function Moving({ tint, label, children }) {
    const t = useLoop(CYCLE_MS);
    const [width, setWidth] = useState(0);

    // A hop and a smaller second hop at the start of each cycle, then still
    const hop = t.interpolate({ inputRange: [0, 0.04, 0.1, 0.13, 0.17, 1], outputRange: [0, -9, 0, -3, 0, 0] });
    const squash = t.interpolate({ inputRange: [0, 0.04, 0.1, 0.12, 0.17, 1], outputRange: [1, 1.02, 0.985, 1.005, 1, 1] });
    // Light band crosses the card just after the hop
    const shineX = t.interpolate({ inputRange: [0, 0.18, 0.46, 1], outputRange: [-140, -140, width + 140, width + 140] });
    const glow = t.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.35, 1, 0.35] });
    const badgeScale = t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [1, 1.12, 1, 1.12, 1] });

    return (
        <Animated.View
            onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
            style={{ transform: [{ translateY: hop }, { scale: squash }] }}
        >
            {children}
            <View pointerEvents="none" style={styles.clip}>
                <Animated.View style={[styles.shine, { transform: [{ translateX: shineX }, { rotate: "18deg" }] }]}>
                    <LinearGradient
                        colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.22)", "rgba(255,255,255,0)"]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={StyleSheet.absoluteFill}
                    />
                </Animated.View>
            </View>
            <Animated.View pointerEvents="none" style={[styles.border, { borderColor: tint, opacity: glow }]} />
            <Badge tint={tint} label={label} scale={badgeScale} />
        </Animated.View>
    );
}

function Badge({ tint, label, scale = 1 }) {
    return (
        <Animated.View pointerEvents="none" style={[styles.badge, { backgroundColor: tint, transform: [{ scale }] }]}>
            <Text style={styles.badgeText}>✨ {label}</Text>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    clip: { position: "absolute", top: 0, left: 0, right: 0, bottom: CARD_GAP, borderRadius: RADIUS, overflow: "hidden" },
    shine: { position: "absolute", top: -40, bottom: -40, width: 90 },
    border: { position: "absolute", top: 0, left: 0, right: 0, bottom: CARD_GAP, borderRadius: RADIUS, borderWidth: 1.5 },
    badge: { position: "absolute", top: -8, right: 14, paddingVertical: 3, paddingHorizontal: 9, borderRadius: 10 },
    badgeText: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.6, color: colors.sheet },
});
