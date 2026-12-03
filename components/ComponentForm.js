import React from 'react';
import { Button, Text, View } from 'react-native';
import PhotoManager from './PhotoManager';
import SmartInput from './SmartInput';

export function CodeList({ label = 'Coduri piesă', values = [], onChange, entries, entryLabel }) {
  return <View>
    <Text>{label}</Text>
    {values.map((value, index) => <View key={index}>
      <SmartInput label={`Codul ${index + 1}`} value={value} catalog="part-code" entries={entries} entryLabel={entryLabel}
        onChangeText={text => onChange(values.map((old, i) => i === index ? text : old))} autoCapitalize="none" />
      <Button title="Șterge codul" color="#b91c1c" onPress={() => onChange(values.filter((_, i) => i !== index))} />
    </View>)}
    <Button title="+ Adaugă cod" onPress={() => onChange([...values, ''])} />
  </View>;
}

export default function ComponentForm({ item, onChange, onRemove, parentPhotos, codeEntries, index }) {
  const update = (key, value) => onChange({ ...item, [key]: value });
  return <View style={{ padding: 8, borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 8, marginVertical: 4 }}>
    <Text style={{ fontWeight: '600' }}>{item.name} · nr. {index + 1}</Text>
    <SmartInput label="Poziție" value={item.position || ''} catalog="component-position" entries={['Stânga', 'Dreapta', 'Centru']} onChangeText={value => update('position', value)} />
    <CodeList values={item.codes} onChange={value => update('codes', value)} entries={codeEntries} entryLabel={item.name} />
    <SmartInput label="Detalii" value={item.details || ''} onChangeText={value => update('details', value)} multiline />
    <PhotoManager photos={item.photos} parentPhotos={parentPhotos} onChange={value => update('photos', value)} />
    <Button title="Elimină exemplarul" color="#b91c1c" onPress={onRemove} />
  </View>;
}
