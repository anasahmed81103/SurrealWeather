import React from "react";
import { StyleSheet, View } from "react-native";
import useLayout from "../hooks/useLayout";

/* ------------------------------------------------------------------
 * ResponsiveColumns — lays the cards out for the window size
 * (see hooks/useLayout.js):
 *
 *   narrow:  [ main ]       one centred column (capped width on big phones)
 *            [ side ]
 *   wide:    [ main ][ side ]  side by side, centred, each column capped
 *
 * main = what's happening now (hero, hours, week); side = the deeper
 * cards (history, details). sidePadding = the screen's total left+right padding.
 * ------------------------------------------------------------------ */

export default function ResponsiveColumns({ main, side, sidePadding }) {
    const { twoColumns, columnWidth, gutter } = useLayout(sidePadding);

    if (!twoColumns) {
        return (
            <View style={[styles.single, { width: columnWidth }]}>
                {main}
                {side}
            </View>
        );
    }

    return (
        <View style={styles.row}>
            <View style={{ width: columnWidth, marginRight: gutter }}>{main}</View>
            {/* pushed down a little so the side cards line up with the hero's text, not the screen edge */}
            <View style={[styles.side, { width: columnWidth }]}>{side}</View>
        </View>
    );
}

const styles = StyleSheet.create({
    single: { alignSelf: "center" },
    row: { flexDirection: "row", justifyContent: "center", alignItems: "flex-start" },
    side: { paddingTop: 28 },
});
