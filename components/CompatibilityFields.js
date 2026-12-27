import React from 'react';
import { IconButton, Text, View } from './Chrome';
import VehicleFields from './VehicleFields';
import { identity } from '../domain/inventory';

export default function CompatibilityFields({ values = [], onChange }) {
  return <View style={{ gap: 4 }}>
    {values.map((item, index) => <View key={item.id || index} style={{ flexDirection: 'row', gap: 4, alignItems: 'flex-start' }}>
      <View style={{ flex: 1 }}>
        <VehicleFields compact make={item.make || ''} model={item.model || ''} onChange={(make, model) => {
          onChange(values.map((old, i) => i === index ? { ...old, make, model } : old));
        }} />
      </View>
      <IconButton label="Elimină asocierea de compatibilitate" icon="trash" onPress={() => onChange(values.filter((_, i) => i !== index))} />
    </View>)}
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <IconButton label="Adaugă asociere de compatibilitate" icon="add"
        onPress={() => onChange([...values, { id: identity(), make: '', model: '' }])} />
      <Text>Adaugă marcă și model compatibile</Text>
    </View>
  </View>;
}
