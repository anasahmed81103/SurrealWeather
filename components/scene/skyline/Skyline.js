import React, { useMemo } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, G, LinearGradient as SvgGradient, Path, Stop } from "react-native-svg";
import { getDrawing } from "./index";
import { skylineColors, rgba } from "./skylineColors";
import SkylineLights from "./SkylineLights";

/* ------------------------------------------------------------------
 * Skyline — the city's landmark on the horizon, lit by the weather.
 *
 * Back to front:
 *   far layer   paler distant rooftops / hills (looks far away)
 *   highlight   pale parts that catch the light (Fuji's snow, white marble, sails)
 *   rim         warm edge on the tops at sunrise / sunset
 *               (the same shape, nudged towards the sun, peeking out)
 *   near layer  the landmark + buildings, coloured from the sky
 *   lights      windows, floodlights, beacons (evening and night)
 *   mist        soft haze over its feet in rain / snow
 *
 * Shapes are drawn once; only the lights animate (opacity, native driver).
 * All drawings use a 400 × 300 box, pinned to the bottom (`bottom` lifts
 * it above the parallax overflow).
 *
 * Window size:
 *   phone (portrait)  one drawing, scaled to the width (top cropped if too tall)
 *   wide window       (tablet, landscape, unfolded foldable) scaling to the width
 *                     would blow the landmark up 3–4× and crop it to its base, so
 *                     it keeps a phone-like size in the middle and the horizon is
 *                     extended on both sides with the country's town (`filler`).
 * ------------------------------------------------------------------ */

const BOX_W = 400;
const BOX_H = 300;
const MAX_HEIGHT = 0.42; // of the window height
const PHONE_CROP = 1.3; // up to ~25% of the drawing's top may be cropped before tiling kicks in
const MAX_SIDE_TILES = 3; // per side — plenty for any screen, keeps it light

/** One drawing at x (in drawing units): far → highlight → rim → near */
function Tile({ art, x, c }) {
    const lit = art.highlight?.layer;
    const highlight = art.highlight && (
        <Path d={art.highlight.d} fill={art.highlight.color} opacity={art.highlight.opacity * c.highlight} />
    );
    return (
        <G transform={`translate(${x}, 0)`}>
            <Path d={art.far} fill={c.far} />
            {lit === "far" && highlight}
            {c.rim && <Path d={art.near} fill={c.rim} opacity={0.85} transform="translate(1.5,-1.8)" />}
            <Path d={art.near} fill="url(#skylineNear)" />
            {lit === "near" && highlight}
        </G>
    );
}

/** Which drawings go where: [{ art, x }] in drawing units, plus the visible width */
function layout(landmark, width, height) {
    const cap = height * MAX_HEIGHT;
    // Phones may lose a little sky off the top of tall landmarks (as always);
    // only switch to tiles when scaling to the width would crop much more
    const fitsWidth = (width * BOX_H) / BOX_W <= cap * PHONE_CROP;
    if (fitsWidth) {
        // Phone: unchanged — one drawing across the width
        return { scale: width / BOX_W, viewW: BOX_W, tiles: [{ art: getDrawing(landmark), x: 0, key: "main" }] };
    }

    const scale = cap / BOX_H; // same height as the cap → landmark stays phone-sized
    const viewW = width / scale;
    const x0 = (viewW - BOX_W) / 2;
    const tiles = [{ art: getDrawing(landmark), x: x0, key: "main" }];
    const sides = Math.min(MAX_SIDE_TILES, Math.ceil(x0 / BOX_W));
    for (let i = 1; i <= sides; i++) {
        // A different seed per tile, so the town doesn't visibly repeat
        const filler = (n) => getDrawing({ id: landmark.filler || "hills", seed: (landmark.seed || 1) + n * 101 });
        tiles.push({ art: filler(i), x: x0 - i * BOX_W, key: `l${i}` });
        tiles.push({ art: filler(-i), x: x0 + i * BOX_W, key: `r${i}` });
    }
    return { scale, viewW, tiles };
}

export default function Skyline({ landmark, kind, phase, bottom = 0 }) {
    // landmark = { id, seed, filler } from pickLandmark()
    const { width, height: screenH } = useWindowDimensions();
    const c = useMemo(() => skylineColors(kind, phase), [kind, phase]);
    const { scale, viewW, tiles } = useMemo(() => layout(landmark, width, screenH), [landmark, width, screenH]);

    const height = Math.min(BOX_H * scale, screenH * MAX_HEIGHT);
    // Wide: the view box covers the whole width exactly. Phone: crop the top if too tall.
    const svgProps = { width, height, viewBox: `0 0 ${viewW} ${BOX_H}`, preserveAspectRatio: "xMidYMax slice" };

    return (
        <View style={[styles.box, { bottom, height }]} pointerEvents="none">
            <Svg {...svgProps}>
                <Defs>
                    <SvgGradient id="skylineNear" x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0" stopColor={c.nearTop} />
                        <Stop offset="1" stopColor={c.nearBottom} />
                    </SvgGradient>
                </Defs>
                {tiles.map((t) => <Tile key={t.key} art={t.art} x={t.x} c={c} />)}
            </Svg>

            {/* Lights per drawing: the same view box, shifted so each tile's windows line up */}
            {c.lights > 0 && tiles.map((t) => (
                <SkylineLights
                    key={t.key}
                    art={t.art}
                    strength={c.lights}
                    flood={c.flood}
                    halo={c.halo}
                    svgProps={{ ...svgProps, viewBox: `${-t.x} 0 ${viewW} ${BOX_H}` }}
                />
            ))}

            {c.mist && (
                <LinearGradient
                    colors={[rgba(c.mist.color, 0), rgba(c.mist.color, c.mist.alpha)]}
                    locations={[0.35, 1]}
                    style={StyleSheet.absoluteFill}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    box: { position: "absolute", left: 0, right: 0 },
});
