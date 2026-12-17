import React from "react";
import { StyleSheet, Text, View } from "react-native";
import SheetFrame, { SheetSection } from "../SheetFrame";
import QuestionInput from "./QuestionInput";
import ComposeBox from "./ComposeBox";
import InboxList from "./InboxList";
import { colors, fonts } from "../theme";

/* ------------------------------------------------------------------
 * FeedbackSheet — Settings → "Feedback & ideas". Always available:
 *   Questions for you  every open hub question (also the ones waved
 *                      away as a card in the list)
 *   Write to us        topic + message → a conversation in the hub Inbox
 *   Your messages      what was sent + the team's replies
 * Replies count as read when the sheet closes (so "NEW" stays visible
 * while reading). `hub` = useFeedbackHub().
 * ------------------------------------------------------------------ */

export default function FeedbackSheet({ visible, onClose, hub }) {
    const close = () => {
        if (hub.unread) hub.markRead();
        onClose();
    };

    return (
        <SheetFrame visible={visible} onClose={close} title="Feedback & ideas">
            <Text style={styles.intro}>
                Surreal Weather is made by a small team. Your ideas shape what comes next, and we read everything.
            </Text>

            {hub.questions.length > 0 && (
                <>
                    <SheetSection title="Questions for you" />
                    {hub.questions.map((q) => (
                        <View key={q.id} style={styles.question}>
                            <Text style={styles.qTitle}>{q.title}</Text>
                            {q.description ? <Text style={styles.qText}>{q.description}</Text> : null}
                            <QuestionInput question={q} onSubmit={(value, id) => hub.answer(q, value, id)} />
                        </View>
                    ))}
                </>
            )}

            <SheetSection title="Write to us" />
            <ComposeBox onSend={hub.send} />

            <SheetSection title="Your messages" />
            <InboxList inbox={hub.inbox} />
        </SheetFrame>
    );
}

const styles = StyleSheet.create({
    intro: { marginTop: 2, fontFamily: fonts.light, fontSize: 14, lineHeight: 20, color: colors.textSoft },
    question: {
        marginBottom: 12,
        padding: 14,
        borderRadius: 18,
        backgroundColor: "rgba(255,255,255,0.05)",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.08)",
    },
    qTitle: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 21, color: colors.text },
    qText: { marginTop: 3, fontFamily: fonts.light, fontSize: 13.5, lineHeight: 19, color: colors.textSoft },
});
