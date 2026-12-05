import React from 'react';
import { Pressable, Text, View, foreground } from './Chrome';
import PartArt from './PartArt';
import { theme } from '../config/theme';

export default function CategoryRow({ label, art, count, onPress, selected = false }) {
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
    accessibilityHint={count == null ? undefined : `${count} bucăți în stoc`}
    accessibilityState={{ selected }} style={{ backgroundColor: theme.surface, borderRadius: 16, minHeight: 57 }}>
    <View style={[foreground, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 5 }]}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: theme.ink, fontWeight: '800' }}>{label}</Text>
        {count != null && <Text style={{ color: theme.mutedInk, fontSize: 12 }}>{count} buc.</Text>}
      </View>
      {art && <PartArt id={art} width={81} height={49} />}
    </View>
  </Pressable>;
}
