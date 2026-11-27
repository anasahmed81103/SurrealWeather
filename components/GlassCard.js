import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { colors, fonts } from "./theme";

/* ------------------------------------------------------------------
 * GlassCard — the frosted panel every section sits in.
 * Dark translucent glass so white text stays readable on any sky,
 * with light "catching" the glass: a bright hairline along the top
 * edge (fades out at the corners) and a soft diagonal sheen.
 * Both are static gradients — drawn once, no animation cost.
 * ------------------------------------------------------------------ */

export default function GlassCard({ title, icon, style, children }) {
    return (
        <View style={[styles.card, style]}>
            <LinearGradient
                pointerEvents="none"
                colors={["rgba(255,255,255,0.09)", "rgba(255,255,255,0)", "rgba(255,255,255,0)"]}
                locations={[0, 0.45, 1]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
            />
            <LinearGradient
                pointerEvents="none"
                colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.55)", "rgba(255,255,255,0)"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.edge}
            />
            {title && (
                <View style={styles.titleRow}>
                    {icon && <MaterialCommunityIcons name={icon} size={14} color={colors.textFaint} />}
                    <Text style={styles.title}>{title.toUpperCase()}</Text>
                </View>
            )}
            {children}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: colors.glass,
        borderColor: colors.glassBorder,
        borderTopColor: "rgba(255,255,255,0.22)",
        borderWidth: 1,
        borderRadius: 24,
        padding: 16,
        marginBottom: 12,
        overflow: "hidden", // keeps the sheen inside the rounded corners
    },
    // Top-edge highlight, inset from the rounded corners
    edge: { position: "absolute", top: 0, left: 24, right: 24, height: 1 },
    titleRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
    title: {
        marginLeft: 6,
        fontFamily: fonts.medium,
        fontSize: 11.5,
        letterSpacing: 1.2,
        color: colors.textFaint,
    },
});
