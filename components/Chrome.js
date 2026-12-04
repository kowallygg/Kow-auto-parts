import React, { useId } from 'react';
import { Pressable as NativePressable, Text as NativeText, TextInput as NativeInput, View as NativeView, StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { theme } from '../config/theme';
import Icon from './Icon';

const palettes = {
  dark: ['#555B64', '#20242A', '#0B0D10', '#030405'],
  ruby: ['#AB2632', '#620B15', '#370409', '#170205'],
  green: ['#397654', '#153D29', '#0B2419', '#040E09'],
};
const rail = '#AFB5BE';

export function ChromeFinish({ tone = 'dark', radius = 16 }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return <NativeView pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden', borderWidth: 1, borderColor: rail, backgroundColor: palettes[tone][3] }]}>
    <Svg width="100%" height="100%">
      <Defs>
        <LinearGradient id={id + 'fill'} x1="0%" y1="0%" x2="0%" y2="100%">
          {palettes[tone].map((color, i) => <Stop key={color} offset={[0, 0.14, 0.58, 1][i]} stopColor={color} />)}
        </LinearGradient>
        <LinearGradient id={id + 'edge'} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor="#626972" /><Stop offset="0.22" stopColor="#FFFFFF" />
          <Stop offset="0.53" stopColor="#777C86" /><Stop offset="0.78" stopColor="#EAECF0" /><Stop offset="1" stopColor="#C12031" />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" rx={radius} fill={`url(#${id}fill)`} stroke={`url(#${id}edge)`} strokeWidth={2} />
    </Svg>
    <NativeView style={{ position: 'absolute', bottom: 1, left: '12%', right: '12%', height: 2 }}>
      <Svg width="100%" height="100%">
        <Defs><LinearGradient id={id + 'rail'}><Stop offset="0" stopColor="#8F1522" stopOpacity={0} /><Stop offset=".5" stopColor="#E44E5B" /><Stop offset="1" stopColor="#8F1522" stopOpacity={0} /></LinearGradient></Defs>
        <Rect width="100%" height="100%" fill={`url(#${id}rail)`} />
      </Svg>
    </NativeView>
  </NativeView>;
}

const colorTone = color => [theme.success, theme.successSurface].includes(color) ? 'green' :
  [theme.ruby, theme.danger, theme.dangerSurface].includes(color) ? 'ruby' : 'dark';

export function Text({ style, ...props }) {
  return <NativeText {...props} style={[{ color: theme.text }, style]} />;
}

export function View({ style, children, ...props }) {
  const shape = StyleSheet.flatten(style) || {};
  const frame = shape.borderRadius && [theme.surface, theme.mutedSurface, theme.dangerSurface, theme.successSurface, theme.anthracite].includes(shape.backgroundColor);
  return <NativeView {...props} style={[style, frame && { borderRadius: 16, borderColor: rail }]}>
    {frame && <ChromeFinish tone={colorTone(shape.backgroundColor)} />}
    {children}
  </NativeView>;
}

export function Pressable({ style, children, ...props }) {
  return <NativePressable {...props} style={style}>{state => {
    const current = typeof style === 'function' ? style(state) : style;
    const shape = StyleSheet.flatten(current) || {};
    const frame = !!shape.borderRadius && !!shape.backgroundColor && shape.borderRadius >= 6;
    return <>
      {frame && <ChromeFinish tone={props.accessibilityState?.checked || props.accessibilityState?.selected ? 'green' : colorTone(shape.backgroundColor)} />}
      {typeof children === 'function' ? children(state) : children}
    </>;
  }}</NativePressable>;
}

export function TouchableOpacity({ style, children, activeOpacity, ...props }) {
  return <Pressable {...props} style={({ pressed }) => [style, pressed && { opacity: activeOpacity ?? 0.8 }]}>{children}</Pressable>;
}

export function TextInput({ style, ...props }) {
  return <NativeView style={{ minHeight: 44, justifyContent: 'center', borderRadius: 16, backgroundColor: theme.surface }}>
    <ChromeFinish />
    <NativeInput placeholderTextColor={theme.muted} {...props} style={[style, { color: theme.text, backgroundColor: 'transparent', borderColor: 'transparent', minHeight: 44, paddingHorizontal: 12 }]} />
  </NativeView>;
}

export function Button({ title, color, onPress, disabled, icon }) {
  return <NativePressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!disabled }}
    disabled={disabled} onPress={onPress} style={({ pressed }) => ({
      minHeight: 44, borderRadius: 16, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 7,
      paddingVertical: 8, paddingHorizontal: 10, opacity: disabled ? 0.48 : pressed ? 0.8 : 1,
      transform: [{ scale: pressed ? 0.98 : 1 }],
    })}>
    <ChromeFinish tone={colorTone(color)} />
    <Icon name={icon || (/qr|scanează/i.test(title) ? 'scan' : /șterge|elimină/i.test(title) ? 'trash' : /salvează|confirmă/i.test(title) ? 'check' : 'chevron')} color={theme.text} size={16} />
    <Text style={{ textAlign: 'center', fontWeight: '700', flexShrink: 1 }}>{title}</Text>
  </NativePressable>;
}
