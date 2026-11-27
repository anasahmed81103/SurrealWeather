import React, { useRef } from "react";
import { Animated, Pressable } from "react-native";

/* ------------------------------------------------------------------
 * PressableScale — a button that sinks a little when pressed and
 * springs back on release, so taps feel physical.
 * Drop-in for TouchableOpacity: same onPress / style / hitSlop / disabled.
 * Only scale + opacity move, on the native driver.
 * ------------------------------------------------------------------ */

export default function PressableScale({ style, scaleTo = 0.92, children, ...props }) {
    const pressed = useRef(new Animated.Value(0)).current;

    const animate = (toValue) =>
        Animated.spring(pressed, { toValue, speed: 40, bounciness: toValue ? 0 : 10, useNativeDriver: true }).start();

    const scale = pressed.interpolate({ inputRange: [0, 1], outputRange: [1, scaleTo] });
    const opacity = pressed.interpolate({ inputRange: [0, 1], outputRange: [1, 0.75] });

    return (
        <Pressable onPressIn={() => animate(1)} onPressOut={() => animate(0)} {...props}>
            <Animated.View style={[style, { opacity, transform: [{ scale }] }]}>{children}</Animated.View>
        </Pressable>
    );
}
