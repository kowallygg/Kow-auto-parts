import React, { useRef } from 'react';
import { Animated, Image, Pressable, Vibration } from 'react-native';
import { branding } from '../config/branding';
import { theme } from '../config/theme';
import { ChromeFinish, Text } from './Chrome';
import Icon from './Icon';
import PartArt from './PartArt';

export const MetalSurface = ChromeFinish;

export function RubyButton({ label, onPress, art, icon, tone = 'dark', style, small = false, horizontal = false, haptic = false }) {
  const scale = useRef(new Animated.Value(1)).current;
  const animate = value => Animated.spring(scale, { toValue: value, useNativeDriver: true, speed: 28, bounciness: 2 }).start();
  return <Animated.View style={[style, { transform: [{ scale }], borderRadius: 16, backgroundColor: theme.black, elevation: 3 }]}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPressIn={() => animate(0.96)} onPressOut={() => animate(1)}
      onPress={() => { if (haptic) Vibration?.vibrate?.(9); onPress(); }}
      style={{ minHeight: small ? 53 : 55, borderRadius: 16, gap: 5, paddingVertical: 7, paddingHorizontal: 5,
        flexDirection: !small || horizontal ? 'row' : 'column', justifyContent: 'center', alignItems: 'center' }}>
      <MetalSurface tone={tone === 'metal' ? 'dark' : tone} />
      {art ? <PartArt id={art} width={small ? 70 : 104} height={small ? 48 : 62} /> : <Icon name={icon || 'box'} color={theme.text} />}
      <Text style={{ fontSize: small ? 12 : 16, fontWeight: '800', textAlign: 'center', flexShrink: 1 }}>{label}</Text>
    </Pressable>
  </Animated.View>;
}

export function Brand({ compact = false }) {
  return <Image source={compact ? branding.compact : branding.panorama} resizeMode="contain"
    accessibilityLabel={compact ? 'KOW' : 'KOW Auto Parts, Professional Inventory'}
    style={{ width: compact ? 116 : '100%', aspectRatio: compact ? 800 / 149 : 853 / 224 }} />;
}
