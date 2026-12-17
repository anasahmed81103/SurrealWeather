import React from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import PressableScale from "./PressableScale";
import SoundNudge from "./SoundNudge";
import { colors, fonts, textShadow } from "./theme";
import { formatClock, formatDate } from "../utils/time";
import { temp as toTemp } from "../utils/units";

/* ------------------------------------------------------------------
 * CityHeader — city name (tap to open the city picker), the city's
 * local date + time, and three round buttons on the right:
 *   share your sky (tinted, so it's easy to find) · sound on/off · settings.
 * `nudge` (optional) shows the SoundNudge bubble under the 🔊 button.
 * `settingsDot`: a small dot on ⚙ when the team has replied to feedback.
 * Sits right under the phone's status bar using safe-area insets,
 * transparent so the sky shows through.
 *
 * Compact mode: once the big temperature has scrolled away (`scrollY`),
 * the date line crossfades into "21° · Clear · 10:42", so the essentials
 * stay in view. Opacity only, native driver.
 * ------------------------------------------------------------------ */

// Scroll range (px) over which the date line turns into the compact line
const SWAP = [120, 200];

export default function CityHeader({ cityName, isHome, localTime, onPress, soundOn, onToggleSound, onOpenSettings, onShare, nudge, scrollY, temp, label, settingsDot }) {
    const insets = useSafeAreaInsets();
    const compact = scrollY && temp != null;
    const dateOpacity = compact ? scrollY.interpolate({ inputRange: SWAP, outputRange: [1, 0], extrapolate: "clamp" }) : 1;
    const nowOpacity = compact ? scrollY.interpolate({ inputRange: SWAP, outputRange: [0, 1], extrapolate: "clamp" }) : 0;
    const nowShift = compact ? scrollY.interpolate({ inputRange: SWAP, outputRange: [6, 0], extrapolate: "clamp" }) : 0;

    return (
        <View style={[styles.header, { paddingTop: insets.top + 6, paddingLeft: 20 + insets.left, paddingRight: 20 + insets.right }]}>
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

            {onShare && <RoundButton icon="share-variant" on accent onPress={onShare} />}
            <RoundButton icon={soundOn ? "volume-high" : "volume-off"} on={soundOn} onPress={onToggleSound} />
            <RoundButton icon="cog-outline" on onPress={onOpenSettings} dot={settingsDot} />

            {nudge && (
                <View style={[styles.nudge, { top: insets.top + 52, right: 20 + insets.right }]} pointerEvents="box-none">
                    {/* 🔊 is the middle button: its centre sits ⚙ (40) + gap (8) + half (20) from the right */}
                    <SoundNudge {...nudge} arrowRight={68} />
                </View>
            )}
        </View>
    );
}

// Small translucent circle; dimmed icon when the feature is off, sky-blue tint for `accent`
function RoundButton({ icon, on, accent, onPress, dot }) {
    return (
        <PressableScale style={[styles.roundButton, on && styles.roundOn, accent && styles.roundAccent]} onPress={onPress} hitSlop={6} scaleTo={0.85}>
            <MaterialCommunityIcons name={icon} size={21} color={on ? "#fff" : "rgba(255,255,255,0.55)"} />
            {dot && <View style={styles.dot} />}
        </PressableScale>
    );
}

const styles = StyleSheet.create({
    header: {
        zIndex: 10, // above the cards, so the sound bubble can overlap them
        elevation: 10,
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
    roundAccent: { backgroundColor: "rgba(125,211,252,0.28)", borderColor: "rgba(125,211,252,0.6)" },
    nudge: { position: "absolute", alignItems: "flex-end" },
    dot: {
        position: "absolute",
        top: 6,
        right: 6,
        width: 9,
        height: 9,
        borderRadius: 5,
        backgroundColor: "#F9A8D4",
        borderWidth: 1.5,
        borderColor: "#0B1838",
    },
});
