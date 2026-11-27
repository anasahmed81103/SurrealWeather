import React, { forwardRef } from "react";
import Svg, { Circle, Defs, LinearGradient, Rect, Stop, Text } from "react-native-svg";
import CardSky from "./CardSky";
import CardSkyline from "./CardSkyline";
import MiniLogo from "./MiniLogo";
import { getWeatherInfo } from "../../utils/weatherCodes";
import { getSummary } from "../../utils/summary";
import { formatClock, formatDate } from "../../utils/time";
import { temp } from "../../utils/units";
import { fonts } from "../theme";

/* ------------------------------------------------------------------
 * ShareCard — the picture people share: a still of their sky with the
 * city's skyline, the temperature, and our name + logo bottom right.
 *
 *   story  1080 × 1920 (9:16) — Instagram / Facebook / WhatsApp status
 *   post   1080 × 1350 (4:5)  — feed posts and chats
 *
 * Drawn entirely in SVG in a 1080-wide box; `width` only sets the
 * on-screen preview size. The ref is the Svg, whose toDataURL() turns
 * it into a full-size PNG (utils/shareImage.js) — no screenshot library.
 * ------------------------------------------------------------------ */

export const W = 1080;
export const FORMATS = { story: 1920, post: 1350 };
const M = 80; // side margin
// Stories: Instagram / Facebook draw the profile bar over the top ~14% and the
// reply box over the bottom ~13%, so text and logo stay inside these insets
const SAFE = { story: { top: 330, bottom: 290 }, post: { top: 150, bottom: M } };
const APP_NAME = "Surreal Weather";

const ShareCard = forwardRef(function ShareCard({ format, width, city, weather, localTime, kind, phase, landmark, moonPhase }, ref) {
    const H = FORMATS[format];
    const story = format === "story";
    const { current, daily } = weather;
    const label = getWeatherInfo(current.weather_code).label;
    const seed = Math.round(localTime.getTime() / 3600000); // same hour → same stars / drops

    // Text block from the top; a story has more room, so everything sits lower and larger
    const y0 = SAFE[format].top;
    const big = story ? 360 : 280;
    const tempY = y0 + 90 + big * 0.82;
    const shadow = { fill: "#000000", opacity: 0.18 };

    // Brand mark, bottom right: logo on the far right, name to its left
    const logo = 84;
    const logoX = W - M - logo;
    const logoY = H - SAFE[format].bottom - logo;

    return (
        <Svg ref={ref} width={width} height={(width * H) / W} viewBox={`0 0 ${W} ${H}`}>
            <CardSky kind={kind} phase={phase} W={W} H={H} moonPhase={moonPhase} seed={seed} />
            <CardSkyline landmark={landmark} kind={kind} phase={phase} W={W} H={H} />

            {/* Shade top and bottom so white text reads on any sky */}
            <Defs>
                <LinearGradient id="cardShade" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor="#000000" stopOpacity="0.38" />
                    <Stop offset="0.42" stopColor="#000000" stopOpacity="0" />
                    <Stop offset="0.8" stopColor="#000000" stopOpacity="0" />
                    <Stop offset="1" stopColor="#000000" stopOpacity="0.45" />
                </LinearGradient>
            </Defs>
            <Rect width={W} height={H} fill="url(#cardShade)" />

            <Text x={M} y={y0} fontFamily={fonts.medium} fontSize={64} fill="#FFFFFF">{city}</Text>
            <Text x={M} y={y0 + 60} fontFamily={fonts.light} fontSize={36} fill="#FFFFFF" opacity={0.8}>
                {`${formatDate(localTime)}  ·  ${formatClock(localTime)}`}
            </Text>

            {/* Giant temperature with a soft offset shadow (SVG filters aren't reliable on phones) */}
            <Text x={M + 4} y={tempY + 6} fontFamily={fonts.thin} fontSize={big} {...shadow}>{`${temp(current.temperature_2m)}°`}</Text>
            <Text x={M} y={tempY} fontFamily={fonts.thin} fontSize={big} fill="#FFFFFF">{`${temp(current.temperature_2m)}°`}</Text>

            <Text x={M} y={tempY + 90} fontFamily={fonts.regular} fontSize={62} fill="#FFFFFF">{label}</Text>
            <Text x={M} y={tempY + 150} fontFamily={fonts.light} fontSize={38} fill="#FFFFFF" opacity={0.85}>
                {`H ${temp(daily.temperature_2m_max[0])}°  ·  L ${temp(daily.temperature_2m_min[0])}°  ·  Feels ${temp(current.apparent_temperature)}°`}
            </Text>
            {story && (
                <>
                    <Circle cx={M + 10} cy={tempY + 223} r={8} fill="#FCD34D" />
                    <Text x={M + 34} y={tempY + 235} fontFamily={fonts.regular} fontSize={36} fill="#FFFFFF" opacity={0.9}>
                        {getSummary(weather)}
                    </Text>
                </>
            )}

            <MiniLogo x={logoX} y={logoY} size={logo} />
            <Text x={logoX - 22} y={logoY + logo / 2 + 13} textAnchor="end" fontFamily={fonts.medium} fontSize={38} fill="#FFFFFF">
                {APP_NAME}
            </Text>
        </Svg>
    );
});

export default ShareCard;
