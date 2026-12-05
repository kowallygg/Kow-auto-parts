import React, { createContext, useContext, useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import { Button, Pressable, Text, View, foreground } from './Chrome';
import Icon from './Icon';
import { theme } from '../config/theme';

export const RouteBack = createContext(null);
export function useRouteBack(handler) {
  const register = useContext(RouteBack);
  const current = useRef(handler);
  current.current = handler;
  useEffect(() => register?.(() => current.current()), [register]);
}

export function confirmDiscard(dirty, leave) {
  if (!dirty) { leave(); return; }
  Alert.alert('Abandonezi modificările?', 'Modificările nesalvate se vor pierde.', [
    { text: 'Continuă editarea', style: 'cancel' }, { text: 'Abandonează', style: 'destructive', onPress: leave },
  ]);
}

export default function AppHeader({ title, onBack, action }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 49, paddingHorizontal: 8, backgroundColor: theme.background, borderBottomWidth: 1, borderColor: '#343941' }}>
    <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Înapoi"
      style={{ width: 42, height: 36, borderRadius: 12, backgroundColor: theme.surface, alignItems: 'center', justifyContent: 'center' }}>
      <View style={foreground}><Icon name="back" color={theme.ink} /></View>
    </Pressable>
    <Text numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '800' }}>{title}</Text>
    {action ? <Button {...action} icon="add" color={theme.ruby} /> : <View style={{ width: 42 }} />}
  </View>;
}
