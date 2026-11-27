import React from "react";
import { Circle, Defs, G, Line, LinearGradient, Path, Polygon, RadialGradient, Rect, Stop } from "react-native-svg";
import { getSkyColors, getCloudColors } from "../scene/skyThemes";
import { getMoonPath } from "../../utils/moonPhase";

/* ------------------------------------------------------------------
 * CardSky — the sky of the share picture as plain SVG elements
 * (no animation: it's a still photo of the live scene).
 *
 *   sky gradient (same colours as the app) → stars → sun / moon glow
 *   → clouds → rain / snow / lightning / mist
 *
 * Everything sits in a W × H box. Random-looking details (stars, drops)
 * come from a seed, so the same moment always gives the same picture.
 * ------------------------------------------------------------------ */

const CLOUDS = { clear: 0, partly: 2, cloudy: 4, fog: 2, rain: 4, snow: 3, thunder: 4 };

/** Tiny seeded random (mulberry32) → () => 0..1 */
function seeded(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** One puffy cloud: overlapping circles on a flat base, faded as a group (no seams) */
function Cloud({ x, y, s, fill, opacity }) {
    return (
        <G opacity={opacity}>
            <Rect x={x - s} y={y - s * 0.2} width={s * 2} height={s * 0.5} rx={s * 0.25} fill={fill} />
            <Circle cx={x - s * 0.45} cy={y - s * 0.1} r={s * 0.42} fill={fill} />
            <Circle cx={x + s * 0.1} cy={y - s * 0.35} r={s * 0.58} fill={fill} />
            <Circle cx={x + s * 0.6} cy={y - s * 0.05} r={s * 0.38} fill={fill} />
        </G>
    );
}

export default function CardSky({ kind, phase, W, H, moonPhase = 0.5, seed = 1 }) {
    const rand = seeded(seed);
    const night = phase === "night";
    const low = phase === "dawn" || phase === "dusk";
    const skyVisible = kind === "clear" || kind === "partly";
    const sky = getSkyColors(kind, phase);
    const [cloudTop, cloudBottom] = getCloudColors(kind, phase);
    const wet = kind === "rain" || kind === "thunder";

    // Sun / moon: top right, lower and warmer at dawn / dusk
    const bx = W * 0.76;
    const by = low ? H * 0.3 : H * 0.17;
    const R = W * 0.075;
    const glowColor = night ? "#C7D2FE" : low ? "#FF9F5A" : "#FFE27A";

    const stars = night && skyVisible
        ? Array.from({ length: 80 }, (_, i) => (
            <Circle key={i} cx={rand() * W} cy={rand() * H * 0.6} r={1 + rand() * 2.6} fill="#FFFFFF" opacity={0.3 + rand() * 0.6} />
        ))
        : null;

    // Spread evenly across the width (with a little jitter), alternating high / low,
    // so they never bunch up behind the text
    const cloudCount = CLOUDS[kind] || 0;
    const clouds = Array.from({ length: cloudCount }, (_, i) => {
        const s = W * (0.16 + rand() * 0.1);
        return (
            <Cloud
                key={i}
                x={W * ((i + 0.5) / cloudCount + (rand() - 0.5) * 0.12)}
                y={H * ((i % 2 ? 0.3 : 0.1) + rand() * 0.08)}
                s={s}
                fill="url(#cardCloud)"
                opacity={kind === "fog" ? 0.35 : 0.75 + rand() * 0.2}
            />
        );
    });

    const rain = wet
        ? Array.from({ length: kind === "thunder" ? 90 : 70 }, (_, i) => {
            const x = rand() * W * 1.1;
            const y = rand() * H;
            const len = H * (0.025 + rand() * 0.03);
            return <Line key={i} x1={x} y1={y} x2={x - len * 0.25} y2={y + len} stroke="#BFE3FF" strokeWidth={2.2} strokeLinecap="round" opacity={0.25 + rand() * 0.3} />;
        })
        : null;

    const snow = kind === "snow"
        ? Array.from({ length: 110 }, (_, i) => (
            <Circle key={i} cx={rand() * W} cy={rand() * H} r={2 + rand() * 5} fill="#FFFFFF" opacity={0.45 + rand() * 0.45} />
        ))
        : null;

    const boltX = W * 0.62;
    const boltY = H * 0.32;
    const u = W * 0.05;
    const bolt = [[0, 0], [-0.9, 1.9], [-0.1, 1.9], [-0.6, 3.6], [1.2, 1.3], [0.3, 1.3], [0.9, 0]]
        .map(([px, py]) => `${boltX + px * u},${boltY + py * u}`)
        .join(" ");

    return (
        <>
            <Defs>
                <LinearGradient id="cardSky" x1="0" y1="0" x2="0" y2="1">
                    {sky.map((c, i) => <Stop key={i} offset={[0, 0.35, 0.7, 1][i]} stopColor={c} />)}
                </LinearGradient>
                <RadialGradient id="cardGlow" cx={bx} cy={by} r={W * 0.42} gradientUnits="userSpaceOnUse">
                    <Stop offset="0" stopColor={glowColor} stopOpacity={night ? 0.35 : 0.55} />
                    <Stop offset="1" stopColor={glowColor} stopOpacity="0" />
                </RadialGradient>
                <LinearGradient id="cardCloud" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={cloudTop} />
                    <Stop offset="1" stopColor={cloudBottom} />
                </LinearGradient>
            </Defs>

            <Rect width={W} height={H} fill="url(#cardSky)" />
            {stars}

            {(skyVisible || kind === "fog") && (
                <G opacity={kind === "fog" ? 0.5 : 1}>
                    <Circle cx={bx} cy={by} r={W * 0.42} fill="url(#cardGlow)" />
                    {night ? (
                        <G transform={`translate(${bx - R}, ${by - R})`}>
                            <Circle cx={R} cy={R} r={R} fill="#FFFFFF" opacity={0.1} />
                            <Path d={getMoonPath(moonPhase, R)} fill="#F2EFE3" />
                        </G>
                    ) : (
                        <Circle cx={bx} cy={by} r={R} fill={low ? "#FFE1B8" : "#FFF6D5"} />
                    )}
                </G>
            )}

            {clouds}
            {kind === "thunder" && <Polygon points={bolt} fill="#FFE27A" opacity={0.95} />}
            {rain}
            {snow}
            {kind === "fog" && [0.38, 0.52, 0.66].map((fy, i) => (
                <Rect key={i} x={-W * 0.1} y={H * fy} width={W * 1.2} height={H * 0.09} rx={H * 0.045} fill="#FFFFFF" opacity={0.12} />
            ))}
        </>
    );
}
