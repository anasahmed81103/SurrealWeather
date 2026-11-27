import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import * as Haptics from "expo-haptics";
import { colors, fonts } from "../theme";

/* ------------------------------------------------------------------
 * Segmented — a row of pill buttons, one selected (e.g. Auto · °C · °F).
 *   options: [{ value, label }]
 * ------------------------------------------------------------------ */

export default function Segmented({ options, value, onChange }) {
    const pick = (v) => {
        if (v === value) return;
        Haptics.selectionAsync().catch(() => {});
        onChange(v);
    };

    return (
        <View style={styles.track}>
            {options.map((o) => {
                const on = o.value === value;
                return (
                    <Pressable key={o.value} onPress={() => pick(o.value)} style={[styles.pill, on && styles.pillOn]}>
                        <Text style={[styles.label, on && styles.labelOn]} numberOfLines={1}>{o.label}</Text>
                    </Pressable>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    track: { flexDirection: "row", padding: 3, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.07)" },
    pill: { flex: 1, alignItems: "center", paddingVertical: 9, borderRadius: 11 },
    pillOn: { backgroundColor: colors.accent },
    label: { fontFamily: fonts.medium, fontSize: 14, color: colors.textSoft },
    labelOn: { color: colors.sheet },
});
