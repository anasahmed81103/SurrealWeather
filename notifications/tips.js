/* ------------------------------------------------------------------
 * tips — short "did you know" lines added to some morning notifications,
 * so people discover the widgets and the climate explorer.
 *
 * Each tip goes out once. `shown` (saved on the phone) maps tip id →
 * when it was scheduled; a time in the past means it was delivered.
 * A tip still in the future was only scheduled, so it can be moved.
 * ------------------------------------------------------------------ */

export const TIPS = [
    { id: "widget", needsNoWidget: true, text: "Tip: long-press your home screen → Widgets → Surreal Weather." },
    { id: "climate", text: "Tip: tap “Explore the year” under “On this day” to see any month's typical weather." },
    { id: "clockWidget", needsNoWidget: true, text: "Tip: try the Clock & Weather widget — time and sky together." },
    { id: "cities", text: "Tip: tap the city name to add more places — each one gets its own skyline." },
];

/**
 * Tips still to show, in order.
 * @param shown       { [id]: ms } from storage
 * @param hasWidget   a widget is already on the home screen → skip widget tips
 */
export function pendingTips(shown, hasWidget, now = Date.now()) {
    return TIPS.filter((tip) => {
        const delivered = shown[tip.id] && shown[tip.id] <= now;
        return !delivered && !(tip.needsNoWidget && hasWidget);
    });
}
