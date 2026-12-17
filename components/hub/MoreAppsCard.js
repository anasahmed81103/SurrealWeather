import React from "react";
import { Image, Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import GlassCard from "../GlassCard";
import PressableScale from "../PressableScale";
import { colors, fonts } from "../theme";
import { track } from "../../utils/analytics";

/* ------------------------------------------------------------------
 * MoreAppsCard — "More from ShahKings" at the bottom of the main page:
 * a row of app tiles (icon, name, Get) from the Feedback Hub; tap opens
 * the store page. Scrolls sideways when there are many apps.
 * Pure UI — `apps` come from useMoreApps (in the screen). Renders nothing
 * until there's at least one app, so no spinner or error on the main page.
 * ------------------------------------------------------------------ */

export default function MoreAppsCard({ apps }) {
    if (!apps?.length) return null;

    const open = (app) => {
        track("more_app_open", { app: String(app.name).slice(0, 60), from: "home" });
        Linking.openURL(app.storeUrl).catch((err) => console.warn("[hub] couldn't open store:", err.message));
    };

    return (
        <GlassCard title="More from ShahKings" icon="storefront-outline">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
                {apps.map((app) => (
                    <PressableScale key={app.appId ?? app.storeUrl} onPress={() => open(app)} style={styles.tile} scaleTo={0.94}>
                        {app.iconUrl ? (
                            <Image source={{ uri: app.iconUrl }} style={styles.icon} />
                        ) : (
                            <View style={[styles.icon, styles.iconBlank]}>
                                <MaterialCommunityIcons name="apps" size={28} color={colors.accent} />
                            </View>
                        )}
                        <Text style={styles.name} numberOfLines={2}>{app.name}</Text>
                        <View style={styles.get}>
                            <MaterialCommunityIcons name="google-play" size={12} color={colors.sheet} />
                            <Text style={styles.getText}>Get</Text>
                        </View>
                    </PressableScale>
                ))}
            </ScrollView>
        </GlassCard>
    );
}

const styles = StyleSheet.create({
    row: { paddingRight: 4 },
    tile: { width: 92, marginRight: 12, alignItems: "center" },
    icon: { width: 64, height: 64, borderRadius: 16 },
    iconBlank: { alignItems: "center", justifyContent: "center", backgroundColor: "rgba(125,211,252,0.14)" },
    name: {
        marginTop: 8,
        minHeight: 34,
        textAlign: "center",
        fontFamily: fonts.medium,
        fontSize: 13,
        lineHeight: 17,
        color: colors.text,
    },
    get: {
        flexDirection: "row",
        alignItems: "center",
        marginTop: 6,
        paddingVertical: 4,
        paddingHorizontal: 11,
        borderRadius: 12,
        backgroundColor: colors.accent,
    },
    getText: { marginLeft: 4, fontFamily: fonts.medium, fontSize: 12, color: colors.sheet },
});
