import React from "react";
import { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { getMoonPath } from "../../utils/moonPhase";

/* ------------------------------------------------------------------
 * MiniLogo — a small vector copy of the app icon (assets/brand/logo2.png):
 * navy tile, golden crescent, warm sun, pastel cloud.
 * Vector (not the PNG) so it's always sharp and never "still loading"
 * when the share picture is captured. Drawn in a 100 × 100 box at (x, y), `size` px.
 * ------------------------------------------------------------------ */

const MOON_R = 21;

export default function MiniLogo({ x, y, size }) {
    return (
        <G transform={`translate(${x}, ${y}) scale(${size / 100})`}>
            <Defs>
                <LinearGradient id="logoTile" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#1E2A5E" />
                    <Stop offset="1" stopColor="#131C3D" />
                </LinearGradient>
                <LinearGradient id="logoCloud" x1="0" y1="0" x2="1" y2="1">
                    <Stop offset="0" stopColor="#F9A8D4" />
                    <Stop offset="0.5" stopColor="#C4B5FD" />
                    <Stop offset="1" stopColor="#67E8F9" />
                </LinearGradient>
            </Defs>

            <Rect width={100} height={100} rx={23} fill="url(#logoTile)" />
            <Rect x={0.75} y={0.75} width={98.5} height={98.5} rx={22.5} fill="none" stroke="#FFFFFF" strokeOpacity={0.16} strokeWidth={1.5} />
            {/* aurora hint */}
            <Path d="M40 14 C 55 22, 62 30, 84 20" stroke="#34D399" strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.55} />
            {/* sun behind, crescent left (lit on its left side → waning phase) */}
            <Circle cx={68} cy={45} r={15} fill="#F6B860" />
            <G transform={`translate(${30 - MOON_R}, ${40 - MOON_R})`}>
                <Path d={getMoonPath(0.86, MOON_R)} fill="#E9B872" />
            </G>
            {/* cloud */}
            <G>
                <Rect x={18} y={56} width={66} height={20} rx={10} fill="url(#logoCloud)" />
                <Circle cx={37} cy={58} r={13} fill="url(#logoCloud)" />
                <Circle cx={56} cy={52} r={17} fill="url(#logoCloud)" />
            </G>
            {/* snow sparkles */}
            {[[32, 86], [46, 90], [60, 85], [72, 90]].map(([cx, cy], i) => (
                <Circle key={i} cx={cx} cy={cy} r={1.8} fill="#FFFFFF" opacity={0.85} />
            ))}
        </G>
    );
}
