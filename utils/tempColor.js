/* ------------------------------------------------------------------
 * tempColor — one colour scale for temperatures, shared by the hourly
 * curve and the 7-day bars, so "cold" and "hot" look the same everywhere.
 *
 *   tempColor(-5) → icy violet-blue ... tempColor(35) → hot red-orange
 *
 * Plain linear mix between a few fixed stops (°C). Pure function.
 * ------------------------------------------------------------------ */

const STOPS = [
    [-15, [167, 139, 250]], // violet — bitter cold
    [-2, [96, 165, 250]], // blue — freezing
    [8, [125, 211, 252]], // sky blue — chilly
    [16, [134, 239, 172]], // mint — mild
    [23, [252, 211, 77]], // yellow — warm
    [30, [251, 146, 60]], // orange — hot
    [38, [239, 68, 68]], // red — very hot
];

const hex = (n) => Math.round(n).toString(16).padStart(2, "0");

export function tempColor(t) {
    if (t <= STOPS[0][0]) return toHex(STOPS[0][1]);
    for (let i = 1; i < STOPS.length; i++) {
        const [t1, c1] = STOPS[i];
        if (t <= t1) {
            const [t0, c0] = STOPS[i - 1];
            const k = (t - t0) / (t1 - t0);
            return toHex(c0.map((v, j) => v + (c1[j] - v) * k));
        }
    }
    return toHex(STOPS[STOPS.length - 1][1]);
}

function toHex([r, g, b]) {
    return `#${hex(r)}${hex(g)}${hex(b)}`;
}
