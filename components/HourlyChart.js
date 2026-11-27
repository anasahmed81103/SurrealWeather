import React from "react";
import { Animated, ScrollView, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from "react-native-svg";
import GlassCard from "./GlassCard";
import WeatherIcon from "./WeatherIcon";
import useLoop from "./scene/useLoop";
import { formatHour, parseCityTime } from "../utils/time";
import { tempColor } from "../utils/tempColor";
import { temp as toTemp } from "../utils/units";
import { colors, fonts } from "./theme";

/* ------------------------------------------------------------------
 * HourlyChart — swipeable next-24-hours strip with a smooth
 * temperature curve on top, and icon / rain chance / time underneath.
 *
 * The curve is coloured by temperature (utils/tempColor.js), one
 * gradient stop per hour, so a warm afternoon glows orange and a cold
 * night turns blue. A soft halo pulses around "now" (native driver).
 * Rain chance also shows as a small bar under each hour.
 * ------------------------------------------------------------------ */

const COL = 58; // width of one hour
const LABEL_SPACE = 28; // room above the curve for the temperature labels
const CURVE_H = 56; // height of the curve area
const SVG_H = LABEL_SPACE + CURVE_H + 10;
const RAIN_CHANCE_MIN = 20; // only show % when rain is reasonably likely
const RAIN_BAR_H = 14; // full height of the rain-chance bar (100%)
const HALO = 22; // size of the pulsing "now" halo

/** Points → smooth SVG path (Catmull-Rom curve through every point) */
function smoothPath(pts) {
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
        const [p0, p1, p2, p3] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
        const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += ` C ${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${p2[0]} ${p2[1]}`;
    }
    return d;
}

/** Breathing ring around the "now" point — an Animated.View over the SVG */
function NowHalo({ x, y, color }) {
    const loop = useLoop(2400);
    const scale = loop.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1.6] });
    const opacity = loop.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.7, 0.1, 0] });

    return (
        <Animated.View
            pointerEvents="none"
            style={[styles.halo, { left: x - HALO / 2, top: y - HALO / 2, borderColor: color, opacity, transform: [{ scale }] }]}
        />
    );
}

export default function HourlyChart({ hourly }) {
    const temps = hourly.temperature_2m;
    const min = Math.min(...temps);
    const span = Math.max(Math.max(...temps) - min, 1);
    const width = temps.length * COL;

    // One point per hour, in the middle of its column
    const pts = temps.map((t, i) => [i * COL + COL / 2, LABEL_SPACE + (1 - (t - min) / span) * CURVE_H]);
    const line = smoothPath(pts);
    const area = `${line} L ${pts[pts.length - 1][0]} ${SVG_H} L ${pts[0][0]} ${SVG_H} Z`;
    const nowColor = tempColor(temps[0]);

    return (
        <GlassCard title="Next 24 hours" icon="clock-outline">
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ width }}>
                    <Svg width={width} height={SVG_H}>
                        <Defs>
                            {/* left → right, one stop per hour, coloured by its temperature */}
                            <LinearGradient id="hourLine" x1="0" y1="0" x2={width} y2="0" gradientUnits="userSpaceOnUse">
                                {pts.map(([x], i) => (
                                    <Stop key={i} offset={x / width} stopColor={tempColor(temps[i])} />
                                ))}
                            </LinearGradient>
                            <LinearGradient id="hourArea" x1="0" y1="0" x2="0" y2="1">
                                <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.22" />
                                <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
                            </LinearGradient>
                        </Defs>
                        <Path d={area} fill="url(#hourArea)" />
                        {/* wide faint copy underneath = a cheap glow */}
                        <Path d={line} stroke="url(#hourLine)" strokeOpacity={0.25} strokeWidth={8} strokeLinecap="round" fill="none" />
                        <Path d={line} stroke="url(#hourLine)" strokeWidth={2.6} strokeLinecap="round" fill="none" />
                        {pts.map(([x, y], i) => (
                            <Circle key={i} cx={x} cy={y} r={i === 0 ? 5 : 2.6} fill={i === 0 ? "#FFFFFF" : tempColor(temps[i])} />
                        ))}
                    </Svg>

                    <NowHalo x={pts[0][0]} y={pts[0][1]} color={nowColor} />

                    {/* temperature labels float just above each point */}
                    {pts.map(([x, y], i) => (
                        <Text key={i} style={[styles.temp, { left: x - COL / 2, top: y - 24 }, i === 0 && styles.nowText]}>
                            {toTemp(temps[i])}°
                        </Text>
                    ))}

                    <View style={styles.row}>
                        {hourly.time.map((time, i) => {
                            const rain = hourly.precipitation_probability?.[i] ?? 0;
                            return (
                                <View key={time} style={[styles.col, i === 0 && styles.nowCol]}>
                                    <WeatherIcon code={hourly.weather_code[i]} isDay={hourly.is_day[i] === 1} size={24} />
                                    <View style={styles.rainTrack}>
                                        {rain > 0 && <View style={[styles.rainBar, { height: (rain / 100) * RAIN_BAR_H }]} />}
                                    </View>
                                    <Text style={styles.rain}>{rain >= RAIN_CHANCE_MIN ? `${rain}%` : " "}</Text>
                                    <Text style={[styles.time, i === 0 && styles.nowText]}>
                                        {i === 0 ? "Now" : formatHour(parseCityTime(time))}
                                    </Text>
                                </View>
                            );
                        })}
                    </View>
                </View>
            </ScrollView>
        </GlassCard>
    );
}

const styles = StyleSheet.create({
    temp: {
        position: "absolute",
        width: COL,
        textAlign: "center",
        fontFamily: fonts.medium,
        fontSize: 14,
        color: colors.text,
    },
    nowText: { fontFamily: fonts.semibold, color: colors.warm },
    halo: { position: "absolute", width: HALO, height: HALO, borderRadius: HALO / 2, borderWidth: 2 },
    row: { flexDirection: "row", marginTop: 2 },
    col: { width: COL, alignItems: "center", paddingVertical: 4, borderRadius: 14 },
    nowCol: { backgroundColor: "rgba(255,255,255,0.08)" },
    rainTrack: { height: RAIN_BAR_H, width: 4, marginTop: 4, justifyContent: "flex-end" },
    rainBar: { width: 4, borderRadius: 2, backgroundColor: colors.rain, opacity: 0.8 },
    rain: { height: 15, marginTop: 2, fontFamily: fonts.medium, fontSize: 11, color: colors.rain },
    time: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.textSoft },
});
