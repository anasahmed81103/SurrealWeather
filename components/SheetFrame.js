import React from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import PressableScale from "./PressableScale";
import { colors, fonts } from "./theme";

/* ------------------------------------------------------------------
 * SheetFrame — the bottom-sheet look shared by Feedback and More apps
 * (same as SettingsSheet): dimmed backdrop (tap to close), dark panel
 * with a handle, a title row with ✕, and a scrolling body.
 * Capped and centred on tablets. Lifts above the keyboard, so text
 * boxes inside stay visible while typing.
 * ------------------------------------------------------------------ */

export default function SheetFrame({ visible, onClose, title, children }) {
    const insets = useSafeAreaInsets();
    const { height } = useWindowDimensions();

    return (
        <Modal visible={visible} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
            <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === "ios" ? "padding" : "height"}>
                <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

                {/* Bottom room for the nav buttons lives INSIDE the scroll content: when the
                    content is taller than the sheet, the list shrinks (flexShrink) and its last
                    row still scrolls clear of the ◁ ○ ▢ bar instead of sliding under it. */}
                <View style={[styles.sheet, { maxHeight: height - insets.top - 24 }]}>
                    <View style={styles.handle} />
                    <View style={styles.titleRow}>
                        <Text style={styles.title}>{title}</Text>
                        <PressableScale onPress={onClose} hitSlop={10} style={styles.close}>
                            <MaterialCommunityIcons name="close" size={20} color={colors.text} />
                        </PressableScale>
                    </View>
                    <ScrollView
                        style={styles.scroll}
                        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                    >
                        {children}
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}

// Small grey section heading, same as in Settings
export const SheetSection = ({ title }) => <Text style={styles.section}>{title.toUpperCase()}</Text>;

const styles = StyleSheet.create({
    backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.5)" },
    sheet: {
        width: "100%",
        maxWidth: 560,
        alignSelf: "center",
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
    scroll: { flexShrink: 1 },
    section: { marginTop: 20, marginBottom: 8, fontFamily: fonts.medium, fontSize: 11.5, letterSpacing: 1.2, color: colors.textFaint },
});
