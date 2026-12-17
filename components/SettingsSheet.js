import React from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import SheetFrame from "./SheetFrame";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import Segmented from "./settings/Segmented";
import PressableScale from "./PressableScale";
import { colors, fonts } from "./theme";

/* ------------------------------------------------------------------
 * SettingsSheet — bottom sheet behind the ⚙ header button:
 *   Units:   temperature (Auto / °C / °F), wind (Auto / km/h / mph / m/s)
 *   Sounds:  ambient sound on/off, 7:30 morning forecast on/off
 *   Widget:  "Add to home screen" (Android)
 *   ShahKings: Feedback & ideas (badge = new replies + open questions),
 *            More apps (both hidden where the hub isn't available)
 *   Privacy: anonymous usage stats on/off (hidden where Firebase isn't available: statsOn = null)
 * Pure UI — the values and actions come from the screen.
 * "Auto" shows what it means right now ("Auto · °F"), from the home city.
 * ------------------------------------------------------------------ */

const TEMP_LABEL = { c: "°C", f: "°F" };
const WIND_LABEL = { kmh: "km/h", mph: "mph", ms: "m/s" };

export default function SettingsSheet({
    visible,
    onClose,
    units,
    onUnits,
    soundOn,
    onToggleSound,
    notesOn,
    onToggleNotes,
    alertsOn,
    onToggleAlerts,
    onAddWidget,
    statsOn,
    onToggleStats,
    onOpenFeedback,
    feedbackBadge,
    onOpenMoreApps,
}) {
    return (
        <SheetFrame visible={visible} onClose={onClose} title="Settings">
            <Section title="Units" />
            <Text style={styles.label}>Temperature</Text>
            <Segmented
                value={units.choice.temp}
                onChange={(v) => onUnits("temp", v)}
                options={[
                    { value: "auto", label: `Auto · ${TEMP_LABEL[units.auto.temp]}` },
                    { value: "c", label: "°C" },
                    { value: "f", label: "°F" },
                ]}
            />
            <Text style={styles.label}>Wind speed</Text>
            <Segmented
                value={units.choice.wind}
                onChange={(v) => onUnits("wind", v)}
                options={[
                    { value: "auto", label: `Auto · ${WIND_LABEL[units.auto.wind]}` },
                    { value: "kmh", label: "km/h" },
                    { value: "mph", label: "mph" },
                    { value: "ms", label: "m/s" },
                ]}
            />
            <Text style={styles.note}>Auto follows the country you're in.</Text>

            <Section title="Sound & notes" />
            <ToggleRow
                icon="volume-high"
                title="Ambient sound"
                subtitle="A few calm seconds of the weather when it loads"
                value={soundOn}
                onChange={onToggleSound}
            />
            <ToggleRow
                icon="bell-ring-outline"
                title="Morning forecast"
                subtitle="One note at 7:30 with today's weather"
                value={notesOn}
                onChange={onToggleNotes}
            />
            <ToggleRow
                icon="bell-alert-outline"
                title="Rain & storm alerts"
                subtitle="A heads-up before rain, snow or a storm starts at home, and how long it lasts"
                value={alertsOn}
                onChange={onToggleAlerts}
            />

            {onAddWidget && (
                <>
                    <Section title="Home screen" />
                    <NavRow icon="widgets-outline" title="Add a widget" subtitle="Clock and weather at a glance" onPress={onAddWidget} />
                </>
            )}

            {onOpenFeedback && (
                <>
                    <Section title="ShahKings" />
                    <NavRow
                        icon="comment-quote-outline"
                        title="Feedback & ideas"
                        subtitle="Questions, ideas, problems — we reply here"
                        badge={feedbackBadge}
                        onPress={onOpenFeedback}
                    />
                    <NavRow icon="storefront-outline" title="More from ShahKings" subtitle="Our other apps and games" onPress={onOpenMoreApps} />
                </>
            )}

            {statsOn !== null && statsOn !== undefined && (
                <>
                    <Section title="Privacy" />
                    <ToggleRow
                        icon="chart-line"
                        title="Usage stats"
                        subtitle="Anonymous usage and crash reports help improve the app. No location or city names."
                        value={statsOn}
                        onChange={onToggleStats}
                    />
                </>
            )}
        </SheetFrame>
    );
}

const Section = ({ title }) => <Text style={styles.section}>{title.toUpperCase()}</Text>;

// A row that opens something: icon · title + subtitle · (badge) · ›
function NavRow({ icon, title, subtitle, badge, onPress }) {
    return (
        <PressableScale onPress={onPress} style={styles.row} scaleTo={0.97}>
            <MaterialCommunityIcons name={icon} size={22} color={colors.accent} />
            <View style={styles.rowTexts}>
                <Text style={styles.rowTitle}>{title}</Text>
                <Text style={styles.rowSub}>{subtitle}</Text>
            </View>
            {badge > 0 && <Text style={styles.badge}>{badge}</Text>}
            <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textFaint} />
        </PressableScale>
    );
}

function ToggleRow({ icon, title, subtitle, value, onChange }) {
    return (
        <Pressable onPress={onChange} style={styles.row}>
            <MaterialCommunityIcons name={icon} size={22} color={value ? colors.accent : colors.textFaint} />
            <View style={styles.rowTexts}>
                <Text style={styles.rowTitle}>{title}</Text>
                <Text style={styles.rowSub}>{subtitle}</Text>
            </View>
            <Switch
                value={value}
                onValueChange={onChange}
                trackColor={{ false: "rgba(255,255,255,0.18)", true: "rgba(125,211,252,0.55)" }}
                thumbColor={value ? colors.accent : "#E5E7EB"}
            />
        </Pressable>
    );
}

const styles = StyleSheet.create({
    section: { marginTop: 20, marginBottom: 6, fontFamily: fonts.medium, fontSize: 11.5, letterSpacing: 1.2, color: colors.textFaint },
    label: { marginTop: 10, marginBottom: 8, fontFamily: fonts.regular, fontSize: 14, color: colors.textSoft },
    note: { marginTop: 8, fontFamily: fonts.light, fontSize: 12.5, color: colors.textFaint },
    row: { flexDirection: "row", alignItems: "center", paddingVertical: 12 },
    rowTexts: { flex: 1, marginHorizontal: 12 },
    rowTitle: { fontFamily: fonts.regular, fontSize: 16, color: colors.text },
    badge: {
        minWidth: 22,
        marginRight: 6,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 11,
        overflow: "hidden",
        textAlign: "center",
        fontFamily: fonts.semibold,
        fontSize: 12,
        color: colors.sheet,
        backgroundColor: colors.accent,
    },
    rowSub: { marginTop: 1, fontFamily: fonts.light, fontSize: 13, color: colors.textFaint },
});
