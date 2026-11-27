import React from "react";
import { Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { getDrawing } from "../scene/skyline";
import { skylineColors } from "../scene/skyline/skylineColors";

/* ------------------------------------------------------------------
 * CardSkyline — the city's skyline (Eiffel Tower, Faisal Mosque, a
 * regional town...) on the share picture: the same drawings and colours
 * as the live scene (components/scene/skyline), as one still layer.
 *
 * Drawings live in a 400 × 300 box: scaled to the picture's width and
 * pinned to the bottom. Night lights are drawn lit (no shimmer — it's a photo).
 * ------------------------------------------------------------------ */

const BOX_W = 400;
const BOX_H = 300;
const WARM = "#FFD28A";
const COOL = "#CFE2FF";

export default function CardSkyline({ landmark, kind, phase, W, H }) {
    if (!landmark) return null;
    const art = getDrawing(landmark);
    const c = skylineColors(kind, phase);
    const k = W / BOX_W;
    const top = H - BOX_H * k;
    const hl = art.highlight;
    const highlight = hl && <Path d={hl.d} fill={hl.color} opacity={hl.opacity * c.highlight} />;

    return (
        <>
            <Defs>
                <LinearGradient id="cardNear" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={c.nearTop} />
                    <Stop offset="1" stopColor={c.nearBottom} />
                </LinearGradient>
                {c.mist && (
                    <LinearGradient id="cardMist" x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0.35" stopColor={c.mist.color} stopOpacity="0" />
                        <Stop offset="1" stopColor={c.mist.color} stopOpacity={c.mist.alpha} />
                    </LinearGradient>
                )}
            </Defs>

            <G transform={`translate(0, ${top}) scale(${k})`}>
                <Path d={art.far} fill={c.far} />
                {hl?.layer === "far" && highlight}
                {c.rim && <Path d={art.near} fill={c.rim} opacity={0.85} transform="translate(1.5,-1.8)" />}
                <Path d={art.near} fill="url(#cardNear)" />
                {hl?.layer === "near" && highlight}

                {art.glow && c.flood > 0 && <Path d={art.glow.d} fill={art.glow.color} opacity={art.glow.opacity * c.flood} />}
                {c.lights > 0 && (
                    <G opacity={c.lights * 0.9}>
                        {(art.windows || []).map((w, i) => (
                            <Rect key={i} x={w.x} y={w.y} width={2} height={3} fill={w.warm ? WARM : COOL} />
                        ))}
                    </G>
                )}
            </G>

            {c.mist && <Rect y={top} width={W} height={BOX_H * k} fill="url(#cardMist)" />}
        </>
    );
}
