import React, { useRef } from 'react';
import { Animated, Image, PixelRatio, Pressable, Vibration, View } from 'react-native';
import { branding } from '../config/branding';
import { theme } from '../config/theme';
import { ChromeFinish, SurfaceTone, Text, foreground } from './Chrome';
import Icon from './Icon';
import PartArt from './PartArt';

export const MetalSurface = ChromeFinish;

export function RubyButton({ label, onPress, art, icon, tone = 'silver', style, small = false, horizontal = false, haptic = false, square = false, count, omitIcon, countColor }) {
  const scale = useRef(new Animated.Value(1)).current;
  const animate = value => Animated.spring(scale, { toValue: value, useNativeDriver: true, speed: 28, bounciness: 2 }).start();
  const showCount = square && count != null;
  const scaledTileHeight = 56 + 59 * Math.max(1, PixelRatio?.getFontScale?.() || 1);
  const ink = tone === 'silver' ? theme.ink : theme.inverse;
  return <Animated.View style={[style, square && { aspectRatio: 1, ...(showCount ? { minHeight: scaledTileHeight } : {}) }, { transform: [{ scale }], borderRadius: 16, backgroundColor: theme.black, elevation: 3 }]}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={count == null ? undefined : `${count} bucăți în stoc`} onPressIn={() => animate(0.96)} onPressOut={() => animate(1)}
      onPress={() => { if (haptic) Vibration?.vibrate?.(9); onPress(); }}
      style={{ minHeight: small ? 53 : 55, borderRadius: 16, gap: 5, paddingVertical: square ? 3 : 7, flex: square ? 1 : undefined, paddingHorizontal: 5,
        flexDirection: !small || horizontal ? 'row' : 'column', justifyContent: 'center', alignItems: 'center' }}>
      <MetalSurface tone={tone} />
      <SurfaceTone.Provider value={tone === 'silver' ? 'light' : 'dark'}>
      <View style={[foreground, { flexDirection: !small || horizontal ? 'row' : 'column', justifyContent: 'center',
        alignItems: 'center', maxWidth: '100%', gap: showCount ? 2 : 5, ...(square ? { width: '100%', flex: 1 } : {}) }]}>
      {art ? <PartArt id={art} flush={square} width={square ? '99%' : small ? 70 : 104} height={showCount ? 44 : square ? '63%' : small ? 48 : 62} /> : omitIcon ? null : <Icon name={icon || 'box'} color={ink} />}
      <Text numberOfLines={square && !showCount ? 2 : undefined} style={{ color: ink, fontSize: small ? 12 : 18, fontWeight: '800', textAlign: 'center', flexShrink: showCount ? 0 : 1 }}>{label}</Text>
      {count != null && <Text style={{ color: countColor || ink, fontSize: 10 }}>{count} buc.</Text>}
      </View>
      </SurfaceTone.Provider>
    </Pressable>
  </Animated.View>;
}

export function Brand({ compact = false }) {
  return <Image source={compact ? branding.compact : branding.panorama} resizeMode="contain"
    accessibilityLabel={compact ? 'KOW' : 'KOW Auto Parts, Professional Inventory'}
    style={{ width: compact ? 116 : '100%', aspectRatio: compact ? 800 / 149 : 853 / 224 }} />;
}
