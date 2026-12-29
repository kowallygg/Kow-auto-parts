import { FormFocus } from './PageScroll';
import React, { createContext, useContext, useId, useRef, useEffect, useState } from 'react';
import { Pressable as NativePressable, Text as NativeText, TextInput as NativeInput, View as NativeView, StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { theme } from '../config/theme';
import Icon from './Icon';

const palettes = {
  silver: ['#FFFFFF', '#FDFEFF', '#F7F8FA', '#E6E9EE'],
  dark: ['#555B64', '#20242A', '#0B0D10', '#030405'],
  ruby: ['#AB2632', '#620B15', '#370409', '#170205'],
  green: ['#397654', '#153D29', '#0B2419', '#040E09'],
};
const rail = '#AFB5BE';
export const foreground = { position: 'relative', zIndex: 1 };
export const SurfaceTone = createContext('dark');

export function ChromeFinish({ tone = 'silver', radius = 16, size }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  return <NativeView pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden', borderWidth: 1, borderColor: rail, backgroundColor: palettes[tone][3] }]}>
    <Svg width={size?.width || "100%"} height={size?.height || "100%"}>
      <Defs>
        <LinearGradient id={id + 'fill'} x1="0%" y1="0%" x2="0%" y2="100%">
          {palettes[tone].map((color, i) => <Stop key={color} offset={[0, 0.14, 0.58, 1][i]} stopColor={color} />)}
        </LinearGradient>
        <LinearGradient id={id + 'edge'} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0" stopColor="#9EA5AE" /><Stop offset="0.22" stopColor="#FFFFFF" />
          <Stop offset="0.53" stopColor="#B8BEC6" /><Stop offset="0.78" stopColor="#F4F6F8" /><Stop offset="1" stopColor="#939CA8" />
        </LinearGradient>
      </Defs>
      <Rect width={size?.width || "100%"} height={size?.height || "100%"} rx={radius} fill={`url(#${id}fill)`} stroke={`url(#${id}edge)`} strokeWidth={2} />
    </Svg>
    {tone !== 'silver' && <NativeView style={{ position: 'absolute', bottom: 1, left: '12%', right: '12%', height: 2 }}>
      <Svg width="100%" height="100%">
        <Defs><LinearGradient id={id + 'rail'}><Stop offset="0" stopColor="#8F1522" stopOpacity={0} /><Stop offset=".5" stopColor="#E44E5B" /><Stop offset="1" stopColor="#8F1522" stopOpacity={0} /></LinearGradient></Defs>
        <Rect width="100%" height="100%" fill={`url(#${id}rail)`} />
      </Svg>
    </NativeView>}
  </NativeView>;
}

const colorTone = color => color === theme.success ? 'green' : color === theme.ruby ? 'ruby' : color === theme.black || color === theme.anthracite ? 'dark' : 'silver';
const lightSurfaces = [theme.surface, theme.mutedSurface, theme.dangerSurface, theme.successSurface];
const surfaceFor = (background, inherited) => lightSurfaces.includes(background) ? 'light'
  : [theme.background, theme.black, theme.anthracite, theme.success, theme.ruby].includes(background) ? 'dark' : inherited;

export function Text({ style, ...props }) {
  const tone = useContext(SurfaceTone);
  const color = StyleSheet.flatten(style)?.color;
  const ink = tone === 'light' ? theme.ink : theme.text;
  const explicit = tone !== 'light' ? color :
    [undefined, theme.text, theme.inverse].includes(color) ? ink :
      [theme.muted, theme.link].includes(color) ? theme.mutedInk : color;
  return <NativeText {...props} style={[{ color: ink }, foreground, style, explicit && { color: explicit }]} />;
}

export function View({ style, children, measureChrome = false, onLayout, ...props }) {
  const [size, setSize] = useState(null);
  const parent = useContext(SurfaceTone);
  const shape = StyleSheet.flatten(style) || {};
  const frame = shape.borderRadius && lightSurfaces.includes(shape.backgroundColor);
  const tone = surfaceFor(shape.backgroundColor, parent);
  return <NativeView {...props} onLayout={measureChrome ? event => {
    const { width, height } = event.nativeEvent.layout;
    setSize(current => current?.width === width && current.height === height ? current : { width, height });
    onLayout?.(event);
  } : onLayout} style={[style, frame && { borderColor: rail }]}>
    {frame && shape.backgroundColor === theme.surface && <ChromeFinish radius={shape.borderRadius} size={size} />}
    <SurfaceTone.Provider value={tone}>{children}</SurfaceTone.Provider>
  </NativeView>;
}

export function Pressable({ style, children, ...props }) {
  const parent = useContext(SurfaceTone);
  return <NativePressable {...props} style={style}>{state => {
    const current = typeof style === 'function' ? style(state) : style;
    const shape = StyleSheet.flatten(current) || {};
    const frame = shape.borderRadius >= 6 && !!shape.backgroundColor;
    const finish = colorTone(shape.backgroundColor);
    return <>
      {frame && <ChromeFinish tone={finish} radius={shape.borderRadius} />}
      <SurfaceTone.Provider value={frame ? (finish === 'silver' ? 'light' : 'dark') : surfaceFor(shape.backgroundColor, parent)}>
        {typeof children === 'function' ? children(state) : children}
      </SurfaceTone.Provider>
    </>;
  }}</NativePressable>;
}

export function TouchableOpacity({ style, children, activeOpacity, ...props }) {
  return <Pressable accessibilityRole="button" {...props} style={({ pressed }) => [style, pressed && { opacity: activeOpacity ?? 0.8 }]}>{children}</Pressable>;
}

export function TextInput({ style, search, focusLast, persistentLabel, leadingLabel, onSubmitEditing, ...props }) {
  const scope = useContext(FormFocus);
  const ref = useRef(null);
  const track = props.editable !== false;
  useEffect(() => track ? scope?.register(ref) : undefined, [scope, track]);
  const advance = scope && track && !props.multiline && !search;
  const submit = event => {
    if (onSubmitEditing?.(event) === false) return;
    if (advance) scope.next(ref, focusLast);
  };
  return <NativeView style={{ minHeight: 44, justifyContent: 'center', borderRadius: 16, backgroundColor: theme.surface }}>
    <ChromeFinish />
    {persistentLabel && <NativeText style={{ ...foreground, marginTop: 6, marginLeft: 12, color: theme.mutedInk, fontSize: 12 }}>
      {persistentLabel}
    </NativeText>}
    {search && <NativeView pointerEvents="none" style={{ position: 'absolute', left: 12, top: 12, zIndex: 2 }}><Icon name="search" size={20} color={theme.ink} /></NativeView>}
    {leadingLabel && <NativeText pointerEvents="none" style={{ position: 'absolute', left: 12, zIndex: 2, color: theme.ink }}>{leadingLabel}</NativeText>}
    <NativeInput ref={ref} {...(advance ? { blurOnSubmit: false, returnKeyType: focusLast ? 'done' : 'next' } : {})} placeholderTextColor={theme.mutedInk} {...props} onSubmitEditing={submit} style={[style, foreground, { color: theme.ink, backgroundColor: 'transparent', borderColor: 'transparent', minHeight: persistentLabel ? 32 : 44, paddingTop: persistentLabel ? 4 : undefined, paddingHorizontal: 12, paddingLeft: leadingLabel ? 53 : search ? 40 : StyleSheet.flatten(style)?.paddingHorizontal ?? 12 }]} />
  </NativeView>;
}

export function Button({ title, color, onPress, disabled, icon, selected, compact = false }) {
  const tone = colorTone(color);
  const ink = tone === 'silver' ? (color === theme.danger ? theme.danger : theme.ink) : theme.inverse;
  return <NativePressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled: !!disabled, selected }}
    disabled={disabled} onPress={onPress} style={({ pressed }) => ({
      minHeight: 44, borderRadius: 16, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 7,
      paddingVertical: 8, paddingHorizontal: 10, opacity: disabled ? 0.48 : pressed ? 0.8 : 1,
      transform: [{ scale: pressed ? 0.98 : 1 }],
    })}>
    <ChromeFinish tone={tone} />
    {!compact && <NativeView style={foreground}><Icon name={icon || (/qr|scanează/i.test(title) ? 'scan' : /șterge|elimină/i.test(title) ? 'trash' : /salvează|confirmă/i.test(title) ? 'check' : 'chevron')} color={ink} size={16} /></NativeView>}
    <NativeText style={{ ...foreground, color: ink, textAlign: 'center', fontWeight: '700', flexShrink: 1 }}>{title}</NativeText>
  </NativePressable>;
}

export function IconButton({ label, icon, onPress, disabled = false, color = theme.ink }) {
  return <NativePressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled}
    onPress={onPress} style={{ minWidth: 42, minHeight: 41, justifyContent: 'center', alignItems: 'center', opacity: disabled ? 0.4 : 1 }}>
    <NativeView style={{ width: 31, height: 31, borderRadius: 10, backgroundColor: theme.surface, alignItems: 'center', justifyContent: 'center' }}>
      <ChromeFinish radius={10} />
      <NativeView style={foreground}><Icon name={icon} color={color} size={16} /></NativeView>
    </NativeView>
  </NativePressable>;
}
