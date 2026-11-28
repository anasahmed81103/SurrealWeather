import { useWindowDimensions } from "react-native";

/* ------------------------------------------------------------------
 * useLayout — how the main screen arranges its cards for the current
 * window. Re-runs on rotation, folding / unfolding and split-screen
 * (useWindowDimensions is the app's window, not the physical screen).
 *
 *   phone (portrait)            one column, full width
 *   big phone / small tablet    one column, capped at SINGLE_MAX and centred
 *   tablet, unfolded foldable,  two columns side by side:
 *   phone in landscape            [now · hours · week] [history · details]
 *
 * Returns { twoColumns, columnWidth }.
 * ------------------------------------------------------------------ */

const TWO_COLUMNS_FROM = 720; // dp of window width
const SINGLE_MAX = 600; // a lone column never gets wider than this (cards look stretched)
const COLUMN_MAX = 520;
const GUTTER = 16; // between the columns (same as the side padding)

export default function useLayout(sidePadding = 32) {
    const { width } = useWindowDimensions();
    const usable = width - sidePadding;
    const twoColumns = width >= TWO_COLUMNS_FROM;

    return {
        twoColumns,
        gutter: GUTTER,
        columnWidth: twoColumns ? Math.min(COLUMN_MAX, (usable - GUTTER) / 2) : Math.min(SINGLE_MAX, usable),
    };
}
