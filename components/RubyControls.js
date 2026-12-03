import React, { useRef } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { branding } from '../config/branding';
import { theme } from '../config/theme';
import Icon from './Icon';
import PartArt from './PartArt';

const tones = {
  metal: ['#FFFFFF', '#E6E8EB', '#B4B8C0', theme.text],
  ruby: ['#C84352', '#9B111E', '#630711', theme.inverse],
  dark: ['#4C525B', '#292D33', '#08090B', theme.inverse],
};

export function MetalSurface({ tone = 'metal' }) {
  const [light, center, dark] = tones[tone];
  return <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
    <Defs><LinearGradient id="finish" x1="0%" y1="0%" x2="0%" y2="100%">
      <Stop offset="0" stopColor={light} /><Stop offset="0.35" stopColor={center} />
      <Stop offset="0.39" stopColor={center} /><Stop offset="1" stopColor={dark} />
    </LinearGradient></Defs>
    <Rect width="100%" height="100%" fill="url(#finish)" />
  </Svg>;
}

export function RubyButton({ label, onPress, art, icon, tone = 'metal', style, small = false, haptic = false }) {
  const scale = useRef(new Animated.Value(1)).current;
  const animate = value => Animated.spring(scale, { toValue: value, useNativeDriver: true, speed: 28, bounciness: 2 }).start();
  const color = tones[tone][3];
  return <Animated.View style={[styles.shell, style, { transform: [{ scale }] }]}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPressIn={() => animate(0.96)} onPressOut={() => animate(1)}
      onPress={() => { if (haptic) Vibration?.vibrate?.(9); onPress(); }}
      style={[styles.button, small && styles.small, { borderColor: tone === 'metal' ? '#fff' : tones[tone][0] }]}>
      <MetalSurface tone={tone} />
      {art ? <PartArt id={art} width={small ? 56 : 104} height={small ? 42 : 62} /> : icon && <Icon name={icon} color={color} />}
      <Text style={{ color, fontSize: small ? 12 : 16, fontWeight: '800', textAlign: 'center' }}>{label}</Text>
    </Pressable>
  </Animated.View>;
}

export function Brand({ compact = false }) {
  const source = compact ? branding.compact : branding.full;
  if (source) return <Image source={source} resizeMode="contain" accessibilityLabel="KOW Auto Parts, Professional Inventory" style={{ width: compact ? 90 : 230, height: compact ? 32 : 70 }} />;
  return <View style={{ flexShrink: 1 }}><Text style={styles.brand}>KOW AUTO PARTS</Text>
    {!compact && <Text style={styles.subtitle}>PROFESSIONAL INVENTORY</Text>}
  </View>;
}

const styles = StyleSheet.create({
  shell: { borderRadius: 12, backgroundColor: '#757B84', elevation: 4, shadowColor: '#08090B', shadowOpacity: 0.3, shadowRadius: 5, shadowOffset: { width: 0, height: 3 } },
  button: { minHeight: 54, gap: 7, padding: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  small: { minHeight: 48, paddingVertical: 5, paddingHorizontal: 3, flexDirection: 'column', gap: 2 },
  brand: { color: theme.black, fontSize: 24, fontWeight: '900' },
  subtitle: { color: theme.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
});
