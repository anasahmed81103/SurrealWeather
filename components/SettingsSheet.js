import React from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import Segmented from "./settings/Segmented";
import PressableScale from "./PressableScale";
import { colors, fonts } from "./theme";

/* ------------------------------------------------------------------
 * SettingsSheet — bottom sheet behind the ⚙ header button:
 *   Units:   temperature (Auto / °C / °F), wind (Auto / km/h / mph / m/s)
 *   Sounds:  ambient sound on/off, 7:30 morning forecast on/off
 *   Widget:  "Add to home screen" (Android)
 *   Privacy: anonymous usage stats on/off (hidden where Firebase isn't available: statsOn = null)
 * Pure UI — the values and actions come from the screen.
 * "Auto" shows what it means right now ("Auto · °F"), from the home city.
 * ------------------------------------------------------------------ */

const TEMP_LABEL = { c: "°C", f: "°F" };
const WIND_LABEL = { kmh: "km/h", mph: "mph", ms: "m/s" };

export default function SettingsSheet({ visible, onClose, units, onUnits, soundOn, onToggleSound, notesOn, onToggleNotes, onAddWidget, statsOn, onToggleStats }) {
    const insets = useSafeAreaInsets();

    return (
        <Modal visible={visible} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
            <View style={styles.backdrop}>
                <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

                <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
                    <View style={styles.handle} />
                    <View style={styles.titleRow}>
                        <Text style={styles.title}>Settings</Text>
                        <PressableScale onPress={onClose} hitSlop={10} style={styles.close}>
                            <MaterialCommunityIcons name="close" size={20} color={colors.text} />
                        </PressableScale>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false}>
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

                        {onAddWidget && (
                            <>
                                <Section title="Home screen" />
                                <PressableScale onPress={onAddWidget} style={styles.row} scaleTo={0.97}>
                                    <MaterialCommunityIcons name="widgets-outline" size={22} color={colors.accent} />
                                    <View style={styles.rowTexts}>
                                        <Text style={styles.rowTitle}>Add a widget</Text>
                                        <Text style={styles.rowSub}>Clock and weather at a glance</Text>
                                    </View>
                                    <MaterialCommunityIcons name="chevron-right" size={22} color={colors.textFaint} />
                                </PressableScale>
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
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

const Section = ({ title }) => <Text style={styles.section}>{title.toUpperCase()}</Text>;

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
    backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.5)" },
    // Full width on phones; a centred panel on tablets / unfolded foldables
    sheet: {
        width: "100%",
        maxWidth: 560,
        alignSelf: "center",
        maxHeight: "88%",
        backgroundColor: "#111a2e",
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        paddingHorizontal: 20,
        paddingTop: 10,
    },
    handle: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.3)", marginBottom: 12 },
    titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
    title: { fontFamily: fonts.semibold, fontSize: 22, color: colors.text },
    close: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.1)" },
    section: { marginTop: 20, marginBottom: 6, fontFamily: fonts.medium, fontSize: 11.5, letterSpacing: 1.2, color: colors.textFaint },
    label: { marginTop: 10, marginBottom: 8, fontFamily: fonts.regular, fontSize: 14, color: colors.textSoft },
    note: { marginTop: 8, fontFamily: fonts.light, fontSize: 12.5, color: colors.textFaint },
    row: { flexDirection: "row", alignItems: "center", paddingVertical: 12 },
    rowTexts: { flex: 1, marginHorizontal: 12 },
    rowTitle: { fontFamily: fonts.regular, fontSize: 16, color: colors.text },
    rowSub: { marginTop: 1, fontFamily: fonts.light, fontSize: 13, color: colors.textFaint },
});
