import React, { useState } from 'react';
import { Button, Pressable, Text, View } from 'react-native';
import PhotoManager from './PhotoManager';
import SmartInput from './SmartInput';
import QuantityStep from './QuantityStep';
import { groupQuantity, isPdc } from '../domain/pdc';
import { theme } from '../config/theme';

export function CodeList({ label = 'Cod', values = [], onChange, entries, entryLabel }) {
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

export default function ComponentForm({ item, onChange, onRemove, parentPhotos, codeEntries, index, pdcTotal, occupied = [] }) {
  const update = (key, value) => onChange({ ...item, [key]: value });
  const positions = item.positions || [];
  const pdc = isPdc(item);
  const [offset, setOffset] = useState(0);
  const total = Number.isSafeInteger(Number(pdcTotal)) ? Math.max(0, Number(pdcTotal)) : 0;
  const pageSize = 12;
  const pageStart = Math.min(offset, Math.max(0, Math.floor((total - 1) / pageSize) * pageSize));
  return <View style={{ padding: 8, borderWidth: 1, borderColor: theme.border, borderRadius: 8, marginVertical: 4 }}>
    <Text style={{ fontWeight: '600' }}>{item.name} · {pdc ? 'grup' : 'nr.'} {index + 1}</Text>
    {pdc ? <>
      <Text>Poziții opționale, din stânga vehiculului spre dreapta</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
        {Array.from({ length: Math.min(pageSize, total - pageStart) }, (_, index) => pageStart + index + 1).map(position => {
          const checked = positions.includes(position);
          return <Pressable key={position} accessibilityRole="checkbox" accessibilityLabel={`Poziția ${position}`} accessibilityState={{ checked, disabled: occupied.includes(position) }}
            disabled={occupied.includes(position)} style={{ minWidth: 42, minHeight: 44, justifyContent: 'center', alignItems: 'center', backgroundColor: checked ? theme.successSurface : theme.mutedSurface }}
            onPress={() => update('positions', checked ? positions.filter(value => value !== position) : [...positions, position].sort((a, b) => a - b))}>
            <Text>{position}</Text>
          </Pressable>;
        })}
      </View>
      {total > pageSize && <View style={{ flexDirection: 'row', gap: 5 }}>
        <Button title="Poziții anterioare" disabled={!pageStart} onPress={() => setOffset(pageStart - pageSize)} />
        <Button title="Poziții următoare" disabled={pageStart + pageSize >= total} onPress={() => setOffset(pageStart + pageSize)} />
      </View>}
      {positions.length ? <Text>Cantitate calculată: {groupQuantity(item)}</Text> :
        <QuantityStep label="Cantitate grup" value={item.quantity ?? 1} max={Number(pdcTotal) || undefined} onChange={value => update('quantity', value)} />}
    </> : <SmartInput label="Poziție" value={item.position || ''} catalog="component-position" entries={['Stânga', 'Dreapta', 'Centru']} onChangeText={value => update('position', value)} />}
    <CodeList values={item.codes} onChange={value => update('codes', value)} entries={codeEntries} entryLabel={item.name} />
    <SmartInput label="Detalii" value={item.details || ''} onChangeText={value => update('details', value)} multiline />
    <PhotoManager photos={item.photos} parentPhotos={parentPhotos} onChange={value => update('photos', value)} />
    <Button title="Elimină exemplarul" color="#b91c1c" onPress={onRemove} />
  </View>;
}
