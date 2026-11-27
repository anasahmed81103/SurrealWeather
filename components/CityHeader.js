import React from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import PressableScale from "./PressableScale";
import { colors, fonts, textShadow } from "./theme";
import { formatClock, formatDate } from "../utils/time";
import { temp as toTemp } from "../utils/units";

/* ------------------------------------------------------------------
 * CityHeader — city name (tap to open the city picker), the city's
 * local date + time, and two round buttons on the right: sound on/off
 * and settings (units, morning forecast, widget).
 * Sits right under the phone's status bar using safe-area insets,
 * transparent so the sky shows through.
 *
 * Compact mode: once the big temperature has scrolled away (`scrollY`),
 * the date line crossfades into "21° · Clear · 10:42", so the essentials
 * stay in view. Opacity only, native driver.
 * ------------------------------------------------------------------ */

// Scroll range (px) over which the date line turns into the compact line
const SWAP = [120, 200];

export default function CityHeader({ cityName, isHome, localTime, onPress, soundOn, onToggleSound, onOpenSettings, scrollY, temp, label }) {
    const insets = useSafeAreaInsets();
    const compact = scrollY && temp != null;
    const dateOpacity = compact ? scrollY.interpolate({ inputRange: SWAP, outputRange: [1, 0], extrapolate: "clamp" }) : 1;
    const nowOpacity = compact ? scrollY.interpolate({ inputRange: SWAP, outputRange: [0, 1], extrapolate: "clamp" }) : 0;
    const nowShift = compact ? scrollY.interpolate({ inputRange: SWAP, outputRange: [6, 0], extrapolate: "clamp" }) : 0;

    return (
        <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
            <View style={styles.left}>
                <PressableScale style={styles.cityButton} onPress={onPress} scaleTo={0.96}>
                    <MaterialCommunityIcons name={isHome ? "home-map-marker" : "map-marker"} size={20} color="#fff" />
                    <Text style={styles.city} numberOfLines={1}>{cityName}</Text>
                    <MaterialCommunityIcons name="chevron-down" size={22} color="rgba(255,255,255,0.8)" />
                </PressableScale>

                <View style={styles.subLine}>
                    <Animated.Text style={[styles.date, { opacity: dateOpacity }]}>
                        {formatDate(localTime)}  ·  {formatClock(localTime)}
                    </Animated.Text>
                    {compact && (
                        <Animated.Text
                            numberOfLines={1}
                            style={[styles.date, styles.now, { opacity: nowOpacity, transform: [{ translateY: nowShift }] }]}
                        >
                            <Text style={styles.nowTemp}>{toTemp(temp)}°</Text>  {label}  ·  {formatClock(localTime)}
                        </Animated.Text>
                    )}
                </View>
            </View>

            <RoundButton icon={soundOn ? "volume-high" : "volume-off"} on={soundOn} onPress={onToggleSound} />
            <RoundButton icon="cog-outline" on onPress={onOpenSettings} />
        </View>
    );
}

// Small translucent circle; dimmed icon when the feature is off
function RoundButton({ icon, on, onPress }) {
    return (
        <PressableScale style={[styles.roundButton, on && styles.roundOn]} onPress={onPress} hitSlop={6} scaleTo={0.85}>
            <MaterialCommunityIcons name={icon} size={21} color={on ? "#fff" : "rgba(255,255,255,0.55)"} />
        </PressableScale>
    );
}

const styles = StyleSheet.create({
    header: {
        flexDirection: "row",
        alignItems: "flex-start",
        paddingHorizontal: 20,
        paddingBottom: 8,
    },
    left: { flex: 1 },
    cityButton: {
        flexDirection: "row",
        alignItems: "center",
        alignSelf: "flex-start",
        paddingVertical: 4,
    },
    city: {
        marginHorizontal: 6,
        fontFamily: fonts.medium,
        fontSize: 25,
        color: "#fff",
        maxWidth: "80%",
        textShadowColor: "rgba(0,0,0,0.3)",
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 4,
    },
    subLine: { marginTop: 2, marginLeft: 26 },
    date: {
        fontFamily: fonts.light,
        fontSize: 14,
        color: "rgba(255,255,255,0.8)",
        ...textShadow,
    },
    // Sits exactly over the date line
    now: { position: "absolute", left: 0, right: 0, top: 0, color: colors.text },
    nowTemp: { fontFamily: fonts.semibold, color: colors.warm },
    roundButton: {
        marginTop: 4,
        marginLeft: 8,
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(255,255,255,0.12)",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.08)",
    },
    roundOn: { backgroundColor: "rgba(255,255,255,0.18)", borderColor: "rgba(255,255,255,0.22)" },
});
