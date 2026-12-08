import React, { useEffect, useRef } from 'react';
import { Animated, DimensionValue, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import theme from '@theme/index';

const { colors, radius } = theme;

interface SkeletonProps {
    width: DimensionValue;
    height: number;
    style?: StyleProp<ViewStyle>;
}

/** Pulsing placeholder block shown while data is loading */
const Skeleton = ({ width, height, style }: SkeletonProps) => {
    const opacity = useRef(new Animated.Value(0.5)).current;

    useEffect(() => {
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
                Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
            ]),
        );
        loop.start();
        return () => loop.stop();
    }, [opacity]);

    return <Animated.View style={[styles.base, { width, height, opacity }, style]} />;
};

export default Skeleton;

const styles = StyleSheet.create({
    base: { borderRadius: radius.lg, backgroundColor: colors.border },
});
