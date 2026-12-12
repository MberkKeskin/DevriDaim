import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/theme';

export function AnimatedFlame({ active, size = 24 }: { active: boolean; size?: number }) {
  const flicker = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
      flicker.stopAnimation();
      flicker.setValue(0);
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(flicker, {
          toValue: 1,
          duration: 380,
          useNativeDriver: true,
        }),
        Animated.timing(flicker, {
          toValue: 0,
          duration: 320,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [active, flicker]);

  const animatedStyle = active
    ? {
        opacity: flicker.interpolate({ inputRange: [0, 1], outputRange: [0.76, 1] }),
        transform: [
          { translateY: flicker.interpolate({ inputRange: [0, 1], outputRange: [1.5, -2] }) },
          { scale: flicker.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.12] }) },
          { rotate: flicker.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '4deg'] }) },
        ],
      }
    : undefined;

  return (
    <View style={[styles.wrap, { width: size + 10, height: size + 10 }]}>
      {active && <View style={[styles.glow, { width: size + 8, height: size + 8 }]} />}
      <Animated.View style={animatedStyle}>
        <Ionicons
          name={active ? 'flame' : 'flame-outline'}
          size={size}
          color={active ? '#FF8A24' : Colors.muted}
        />
      </Animated.View>
      {active && (
        <Animated.View
          style={[
            styles.core,
            {
              opacity: flicker.interpolate({ inputRange: [0, 1], outputRange: [1, 0.66] }),
              transform: [{ scale: flicker.interpolate({ inputRange: [0, 1], outputRange: [1, 0.78] }) }],
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  glow: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(255, 138, 36, 0.16)',
  },
  core: {
    position: 'absolute',
    bottom: 8,
    width: 6,
    height: 9,
    borderRadius: 4,
    backgroundColor: '#FFE17A',
  },
});
