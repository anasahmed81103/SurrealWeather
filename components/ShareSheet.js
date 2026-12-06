import React, { useRef, useState } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import * as Haptics from "expo-haptics";
import ShareCard, { FORMATS, W } from "./share/ShareCard";
import Segmented from "./settings/Segmented";
import PressableScale from "./PressableScale";
import FadeIn from "./FadeIn";
import { shareCardImage } from "../utils/shareImage";
import { track } from "../utils/analytics";
import { colors, fonts } from "./theme";

/* ------------------------------------------------------------------
 * ShareSheet — "Share your sky": a preview of the picture, Story (9:16)
 * or Post (4:5), and one Share button that opens the phone's share sheet
 * (WhatsApp, Instagram Stories, Facebook Stories... all live there).
 * `scene` = everything the card draws: { city, weather, localTime, kind,
 * phase, landmark, moonPhase }.
 * ------------------------------------------------------------------ */

const FORMAT_OPTIONS = [
    { value: "story", label: "Story  9:16" },
    { value: "post", label: "Post  4:5" },
];

export default function ShareSheet({ visible, onClose, scene }) {
    const insets = useSafeAreaInsets();
    const { width: screenW, height: screenH } = useWindowDimensions();
    const card = useRef(null);
    const [format, setFormat] = useState("story");
    const [busy, setBusy] = useState(false);
    const [failed, setFailed] = useState(false);

    if (!scene?.weather) return null;

    // Preview as big as fits: leave room for the controls under it
    const maxH = screenH - insets.top - insets.bottom - 230;
    const previewW = Math.min(screenW - 64, (maxH * W) / FORMATS[format]);

    const share = async () => {
        if (busy) return;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        setBusy(true);
        setFailed(false);
        const ok = await shareCardImage(card.current, W, FORMATS[format]);
        setBusy(false);
        if (!ok) setFailed(true);
        track("share_image", { format, ok: ok ? "yes" : "no" });
    };

    return (
        <Modal visible={visible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
            <View style={[styles.backdrop, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }]}>
                <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

                <View style={styles.titleRow}>
                    <Text style={styles.title}>Share your sky</Text>
                    <PressableScale onPress={onClose} hitSlop={10} style={styles.close}>
                        <MaterialCommunityIcons name="close" size={20} color={colors.text} />
                    </PressableScale>
                </View>

                <FadeIn key={format} distance={12} style={styles.preview}>
                    <View style={styles.cardFrame}>
                        <ShareCard ref={card} format={format} width={previewW} {...scene} />
                    </View>
                </FadeIn>

                <View style={styles.controls}>
                    <Segmented options={FORMAT_OPTIONS} value={format} onChange={setFormat} />

                    <PressableScale onPress={share} style={styles.shareButton} scaleTo={0.96}>
                        {busy ? (
                            <ActivityIndicator color={colors.sheet} />
                        ) : (
                            <>
                                <MaterialCommunityIcons name="share-variant" size={20} color={colors.sheet} />
                                <Text style={styles.shareText}>Share</Text>
                            </>
                        )}
                    </PressableScale>

                    <View style={styles.apps}>
                        {["whatsapp", "instagram", "facebook"].map((icon) => (
                            <MaterialCommunityIcons key={icon} name={icon} size={16} color={colors.textFaint} />
                        ))}
                        <Text style={styles.appsText}>
                            {failed ? "Couldn't make the picture — please try again." : "WhatsApp, Instagram & Facebook Stories and more"}
                        </Text>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    backdrop: { flex: 1, paddingHorizontal: 24, backgroundColor: "rgba(4,8,20,0.92)" },
    titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: "100%", maxWidth: 480, alignSelf: "center" },
    title: { fontFamily: fonts.semibold, fontSize: 22, color: colors.text },
    close: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.1)" },
    preview: { flex: 1, alignItems: "center", justifyContent: "center" },
    cardFrame: {
        borderRadius: 18,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.14)",
    },
    controls: { gap: 12, width: "100%", maxWidth: 480, alignSelf: "center" },
    shareButton: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        height: 52,
        borderRadius: 26,
        backgroundColor: colors.accent,
    },
    shareText: { marginLeft: 8, fontFamily: fonts.semibold, fontSize: 17, color: colors.sheet },
    apps: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
    appsText: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.textFaint },
});
