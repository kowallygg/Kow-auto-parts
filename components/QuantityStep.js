import { Button, Text, TextInput, View } from './Chrome';
import React from 'react';

import { theme } from '../config/theme';

export default function QuantityStep({ label, value, onChange, min = 1, max, compact = false }) {
  const numeric = Number(value) || 0;
  const step = delta => onChange(String(Math.min(max ?? Infinity, Math.max(min, numeric + delta))));
  return <View style={{ gap: 5 }}>
    {!compact && <Text style={{ color: theme.text, fontWeight: '700' }}>{label}</Text>}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 2 : 8 }}>
      <Button compact={compact} title="−" color={theme.anthracite} disabled={numeric <= min} onPress={() => step(-1)} />
      <TextInput accessibilityLabel={label} keyboardType="number-pad" value={String(value)} onChangeText={text => onChange(text.replace(/[^0-9]/g, ''))}
        style={{ minWidth: compact ? 29 : 72, ...(compact ? { paddingHorizontal: 2 } : {}), minHeight: 44, textAlign: 'center', color: theme.text, backgroundColor: theme.surface, borderRadius: 8 }} />
      <Button compact={compact} title="+" color={theme.anthracite} disabled={max != null && numeric >= max} onPress={() => step(1)} />
    </View>
  </View>;
}
