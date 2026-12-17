import React from "react";
import { StyleSheet, Text, View } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { colors, fonts } from "../theme";

/* ------------------------------------------------------------------
 * InboxList — "Your messages": every conversation with the team, newest
 * first. The user's messages sit on the right, the team's replies on the
 * left (with a "NEW" tag until the Feedback screen is opened).
 * Pure UI — `inbox` comes from useFeedbackHub.
 * ------------------------------------------------------------------ */

const when = (iso) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

export default function InboxList({ inbox }) {
    if (!inbox.length) {
        return <Text style={styles.empty}>Nothing yet. Messages you send, and our replies, will appear here.</Text>;
    }

    return inbox.map((c) => (
        <View key={c.conversationId} style={styles.convo}>
            <View style={styles.head}>
                <MaterialCommunityIcons name="message-text-outline" size={15} color={colors.textFaint} />
                <Text style={styles.subject} numberOfLines={1}>{c.subject || "Your feedback"}</Text>
                {c.unread && <Text style={styles.newTag}>NEW</Text>}
            </View>
            {c.messages.map((m) => {
                const mine = m.from === "me";
                return (
                    <View key={m.id} style={[styles.bubble, mine ? styles.mine : styles.team]}>
                        {!mine && <Text style={styles.from}>ShahKings team</Text>}
                        <Text style={styles.body}>{m.body}</Text>
                        <Text style={styles.time}>{when(m.at)}</Text>
                    </View>
                );
            })}
        </View>
    ));
}

const styles = StyleSheet.create({
    empty: { fontFamily: fonts.light, fontSize: 13.5, lineHeight: 19, color: colors.textFaint },
    convo: { marginBottom: 16 },
    head: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
    subject: { flex: 1, marginLeft: 6, fontFamily: fonts.medium, fontSize: 13.5, color: colors.textSoft },
    newTag: {
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 8,
        overflow: "hidden",
        fontFamily: fonts.semibold,
        fontSize: 10,
        color: colors.sheet,
        backgroundColor: colors.accent,
    },
    bubble: { maxWidth: "86%", marginTop: 6, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 16 },
    mine: { alignSelf: "flex-end", backgroundColor: "rgba(125,211,252,0.18)", borderBottomRightRadius: 4 },
    team: { alignSelf: "flex-start", backgroundColor: "rgba(255,255,255,0.09)", borderBottomLeftRadius: 4 },
    from: { marginBottom: 2, fontFamily: fonts.medium, fontSize: 11.5, color: colors.accent },
    body: { fontFamily: fonts.regular, fontSize: 14.5, lineHeight: 20, color: colors.text },
    time: { marginTop: 3, alignSelf: "flex-end", fontFamily: fonts.light, fontSize: 11, color: colors.textFaint },
});
