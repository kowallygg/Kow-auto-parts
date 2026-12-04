import React, { createContext, useContext, useEffect, useRef } from 'react';
import { Alert } from 'react-native';
import { Pressable, Text, View } from './Chrome';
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

export default function AppHeader({ title, onBack }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 49, paddingHorizontal: 8, backgroundColor: theme.background, borderBottomWidth: 1, borderColor: '#343941' }}>
    <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Înapoi"
      style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="back" color={theme.text} />
    </Pressable>
    <Text numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '800' }}>{title}</Text>
    <View style={{ width: 46 }} />
  </View>;
}
