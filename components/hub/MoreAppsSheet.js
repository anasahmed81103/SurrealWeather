import React from "react";
import { ActivityIndicator, Image, Linking, StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import SheetFrame from "../SheetFrame";
import PressableScale from "../PressableScale";
import useMoreApps from "../../hooks/useMoreApps";
import { colors, fonts } from "../theme";
import { track } from "../../utils/analytics";

/* ------------------------------------------------------------------
 * MoreAppsSheet — "More from ShahKings": the other apps, as published in
 * the Feedback Hub (promotions). Each row: icon (or a placeholder), name,
 * optional text and banner image; tapping opens its store page.
 * Loading / error (with retry) / empty states — never a blank sheet.
 * ------------------------------------------------------------------ */

export default function MoreAppsSheet({ visible, onClose }) {
    const { status, apps, retry } = useMoreApps(visible);

    const open = (app) => {
        track("more_app_open", { app: String(app.name).slice(0, 60), from: "settings" });
        Linking.openURL(app.storeUrl).catch((err) => console.warn("[hub] couldn't open store:", err.message));
    };

    return (
        <SheetFrame visible={visible} onClose={onClose} title="More from ShahKings">
            <Text style={styles.intro}>Other apps and games made with the same care. All free to try.</Text>

            {status === "loading" && <ActivityIndicator color={colors.accent} style={styles.state} />}

            {status === "error" && (
                <View style={styles.state}>
                    <Text style={styles.stateText}>Couldn't load the list. Check your connection.</Text>
                    <PressableScale onPress={retry} style={styles.retry}>
                        <Text style={styles.retryText}>Try again</Text>
                    </PressableScale>
                </View>
            )}

            {status === "ready" && !apps.length && (
                <Text style={[styles.stateText, styles.state]}>New apps are on the way. Check back soon!</Text>
            )}

            {status === "ready" &&
                apps.map((app) => (
                    <PressableScale key={app.appId ?? app.storeUrl} onPress={() => open(app)} style={styles.card} scaleTo={0.97}>
                        {app.imageUrl ? <Image source={{ uri: app.imageUrl }} style={styles.banner} resizeMode="cover" /> : null}
                        <View style={styles.row}>
                            {app.iconUrl ? (
                                <Image source={{ uri: app.iconUrl }} style={styles.icon} />
                            ) : (
                                <View style={[styles.icon, styles.iconBlank]}>
                                    <MaterialCommunityIcons name="apps" size={26} color={colors.accent} />
                                </View>
                            )}
                            <View style={styles.texts}>
                                <Text style={styles.name} numberOfLines={1}>{app.name}</Text>
                                {app.text ? <Text style={styles.text} numberOfLines={3}>{app.text}</Text> : null}
                            </View>
                            <View style={styles.get}>
                                <MaterialCommunityIcons name="google-play" size={14} color={colors.sheet} />
                                <Text style={styles.getText}>Get</Text>
                            </View>
                        </View>
                    </PressableScale>
                ))}
        </SheetFrame>
    );
}

const styles = StyleSheet.create({
    intro: { marginTop: 2, marginBottom: 14, fontFamily: fonts.light, fontSize: 14, lineHeight: 20, color: colors.textSoft },
    state: { marginVertical: 28, alignItems: "center" },
    stateText: { textAlign: "center", fontFamily: fonts.regular, fontSize: 14, color: colors.textFaint },
    retry: { marginTop: 12, paddingVertical: 8, paddingHorizontal: 18, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.12)" },
    retryText: { fontFamily: fonts.medium, fontSize: 14, color: colors.text },
    card: {
        marginBottom: 12,
        borderRadius: 20,
        overflow: "hidden",
        backgroundColor: "rgba(255,255,255,0.06)",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.1)",
    },
    banner: { width: "100%", aspectRatio: 2 },
    row: { flexDirection: "row", alignItems: "center", padding: 12 },
    icon: { width: 56, height: 56, borderRadius: 14 },
    iconBlank: { alignItems: "center", justifyContent: "center", backgroundColor: "rgba(125,211,252,0.14)" },
    texts: { flex: 1, marginHorizontal: 12 },
    name: { fontFamily: fonts.medium, fontSize: 16.5, color: colors.text },
    text: { marginTop: 2, fontFamily: fonts.light, fontSize: 13, lineHeight: 18, color: colors.textSoft },
    get: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 7,
        paddingHorizontal: 13,
        borderRadius: 16,
        backgroundColor: colors.accent,
    },
    getText: { marginLeft: 5, fontFamily: fonts.medium, fontSize: 13.5, color: colors.sheet },
});
