import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G, Path, Text as SvgText } from "react-native-svg";
import GlassCard from "../GlassCard";
import useLoop from "../scene/useLoop";
import { wind, windUnit } from "../../utils/units";
import { colors, fonts } from "../theme";

/* ------------------------------------------------------------------
 * WindCard — speed, a plain-words description and a compass whose
 * arrow points the way the wind is blowing.
 *
 * The arrow is its own Animated.View on top of the static dial: it
 * swings round into place when the card appears, then sways a little —
 * more in strong wind (native driver, the SVG itself never changes).
 * ------------------------------------------------------------------ */

const DIRECTIONS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

/** 0–360° → "NW" etc. */
const toCompass = (deg) => DIRECTIONS[Math.round(deg / 45) % 8];

function describe(kmh) {
    if (kmh < 6) return "Calm";
    if (kmh < 20) return "Light breeze";
    if (kmh < 39) return "Breezy";
    if (kmh < 62) return "Strong wind";
    return "Gale";
}

const SIZE = 58;

/** How far (°) the needle sways each way: barely in calm air, a lot in a gale */
const swayFor = (kmh) => Math.min(1 + kmh / 6, 9);

function Compass({ direction, speed }) {
    // Weather data gives where wind comes FROM; the arrow shows where it goes
    const rotation = (direction + 180) % 360;

    // Swing in from north (a full turn + the heading, so it visibly spins)
    const spinIn = useRef(new Animated.Value(0)).current;
    useEffect(() => {
        spinIn.setValue(0);
        Animated.timing(spinIn, {
            toValue: 360 + rotation,
            duration: 1600,
            delay: 300,
            easing: Easing.out(Easing.back(1.4)), // overshoots a touch, like a real needle
            useNativeDriver: true,
        }).start();
    }, [rotation]);

    const a = swayFor(speed);
    const sway = useLoop(Math.max(1800, 4200 - speed * 30)).interpolate({
        inputRange: [0, 0.25, 0.5, 0.75, 1],
        outputRange: [0, a, 0, -a, 0],
    });
    const rotate = Animated.add(spinIn, sway).interpolate({
        inputRange: [-360, 1080],
        outputRange: ["-360deg", "1080deg"],
    });

    return (
        <View style={styles.compass}>
            <Svg width={SIZE} height={SIZE} viewBox="0 0 60 60">
                <Circle cx="30" cy="30" r="27" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" fill="none" />
                {[0, 90, 180, 270].map((deg) => (
                    <G key={deg} transform={`rotate(${deg} 30 30)`}>
                        <Path d="M30 3 L30 7" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" strokeLinecap="round" />
                    </G>
                ))}
                <SvgText x="30" y="15" fontSize="7" fill={colors.textFaint} textAnchor="middle">N</SvgText>
            </Svg>
            <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate }] }]}>
                <Svg width={SIZE} height={SIZE} viewBox="0 0 60 60">
                    <Path d="M30 14 L36 30 L30 26 L24 30 Z" fill={colors.accent} />
                    <Path d="M30 46 L30 30" stroke={colors.accent} strokeWidth="2" strokeLinecap="round" />
                    <Circle cx="30" cy="30" r="2.5" fill="#FFFFFF" />
                </Svg>
            </Animated.View>
        </View>
    );
}

export default function WindCard({ speed = 0, direction = 0, style }) {
    return (
        <GlassCard title="Wind" icon="weather-windy" style={style}>
            <View style={styles.row}>
                <View style={styles.texts}>
                    <Text style={styles.value}>
                        {wind(speed)}
                        <Text style={styles.unit}> {windUnit()}</Text>
                    </Text>
                    <Text style={styles.note}>{describe(speed)}</Text>
                    <Text style={styles.note}>From {toCompass(direction)}</Text>
                </View>
                <Compass direction={direction} speed={speed} />
            </View>
        </GlassCard>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", alignItems: "center" },
    compass: { width: SIZE, height: SIZE },
    texts: { flex: 1 },
    value: { fontFamily: fonts.regular, fontSize: 26, color: colors.text },
    unit: { fontFamily: fonts.regular, fontSize: 13, color: colors.textSoft },
    note: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.textSoft },
});
