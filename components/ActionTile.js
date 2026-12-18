import React from 'react';
import { Pressable, Text, View } from './Chrome';
import Icon from './Icon';
import { theme } from '../config/theme';

export default function ActionTile({ label, caption = label, icon, overlay, color = theme.ink, selected, disabled, onPress, children }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected, disabled }}
    disabled={disabled} onPress={onPress} style={{ flex: 1, minHeight: 44, padding: 2, alignItems: 'center',
      justifyContent: 'center', borderRadius: 9, backgroundColor: selected ? theme.successSurface : theme.surface,
      opacity: disabled ? 0.45 : 1 }}>
    {icon && <View><Icon name={icon} color={color} size={19} />
      {overlay && <View style={{ position: 'absolute', right: -6, bottom: -3, backgroundColor: theme.surface }}>
        <Icon name={overlay} color={theme.success} size={12} />
      </View>}</View>}
    {children}
    <Text style={{ color, textAlign: 'center', fontSize: icon ? 10 : 12, fontWeight: '700' }}>{caption}</Text>
  </Pressable>;
}
