import { Alert } from 'react-native';
import YearSelect from './YearSelect';
import React from 'react';
import { IconButton, Text, View } from './Chrome';
import VehicleFields from './VehicleFields';
import { fold, identity } from '../domain/inventory';

export default function CompatibilityFields({ values = [], onChange }) {
  return <View style={{ gap: 4 }}>
    {values.map((item, index) => <View key={item.id || index} style={{ flexDirection: 'row', gap: 4, alignItems: 'flex-start' }}>
      <View style={{ flex: 1 }}>
        <VehicleFields compact make={item.make || ''} model={item.model || ''} onChange={(make, model) => {
          const changed = fold(make) !== fold(item.make) || fold(model) !== fold(item.model);
          const update = years => onChange(values.map((old, i) => i === index ? { ...old, make, model, years } : old));
          if (!changed || !item.years?.length) { update(item.years); return; }
          Alert.alert('Schimbi vehiculul compatibil?', 'Alege ce se întâmplă cu anii deja selectați.', [
            { text: 'Renunță', style: 'cancel' },
            { text: 'Reselectează anii', onPress: () => update([]) },
            { text: 'Păstrează anii', onPress: () => update(item.years) },
          ]);
        }} />
        <YearSelect label="Ani compatibili ai vehiculului" multiple value={item.years} onChange={years =>
          onChange(values.map((old, i) => i === index ? { ...old, years } : old))} />
      </View>
      <IconButton label="Elimină asocierea de compatibilitate" icon="trash" onPress={() => onChange(values.filter((_, i) => i !== index))} />
    </View>)}
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <IconButton label="Adaugă asociere de compatibilitate" icon="add"
        onPress={() => onChange([...values, { id: identity(), make: '', model: '' }])} />
      <Text style={{ flex: 1 }}>Adaugă marcă și model compatibile</Text>
    </View>
  </View>;
}
