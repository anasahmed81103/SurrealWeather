import React, { useEffect, useRef } from "react";
import { Animated, Easing } from "react-native";

/* ------------------------------------------------------------------
 * FadeIn — wraps anything so it fades, slides up and grows slightly
 * into place when it mounts. Give siblings increasing `delay`s for a
 * staggered entrance. Native driver (opacity + transform only).
 * ------------------------------------------------------------------ */

export default function FadeIn({ delay = 0, distance = 28, style, children }) {
    const progress = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(progress, {
            toValue: 1,
            duration: 700,
            delay,
            easing: Easing.out(Easing.exp), // fast start, long soft landing
            useNativeDriver: true,
        }).start();
    }, []);

    const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] });
    const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] });
    const opacity = progress.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1] });

    return (
        <Animated.View style={[style, { opacity, transform: [{ translateY }, { scale }] }]}>
            {children}
        </Animated.View>
    );
}
