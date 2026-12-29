import React from 'react';
import { View } from './Chrome';

export default function FieldPair({ children }) {
  return <View style={{ flexDirection: 'row', gap: 4, alignItems: 'flex-start' }}>
    {React.Children.toArray(children).map(child => <View key={child.key} style={{ flex: 1, minWidth: 0 }}>{child}</View>)}
  </View>;
}
