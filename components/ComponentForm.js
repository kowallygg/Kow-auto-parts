import { editableAccessoryPosition, presetPosition } from '../config/accessoryPositions';
import { Button, IconButton, Pressable, Text, View } from './Chrome';
import React, { useState } from 'react';

import PhotoManager from './PhotoManager';
import SmartInput from './SmartInput';
import QuantityStep from './QuantityStep';
import { groupQuantity, isPdc } from '../domain/pdc';
import { theme } from '../config/theme';

export function CodeList({ label = 'Cod', values = [], onChange, entries, entryLabel }) {
  const rows = values.length ? values : [''];
  const setCode = (index, text) => onChange(rows.map((old, i) => i === index ? text : old));
  return <View style={{ gap: 2 }}>
    {rows.map((value, index) => <View key={index} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 3 }}>
      <View style={{ flex: 1 }}>
        <SmartInput label={label} value={value} catalog="part-code" entries={entries} entryLabel={entryLabel}
          onChangeText={text => setCode(index, text)} autoCapitalize="none" />
      </View>
      {index === 0 && <IconButton label="Adaugă cod" icon="add" onPress={() => onChange([...rows, ''])} />}
    </View>)}
  </View>;
}

export function AccessoryFields({ fields = [], item, onChange }) {
  return fields.map(({ key, label, catalog, entries }) => <SmartInput key={key} label={label} catalog={catalog}
    entries={entries} value={item[key] || ''} onChangeText={value => onChange(key, value)} />);
}

export default function ComponentForm({ item, onChange, onRemove, parentPhotos, codeEntries, index, pdcTotal, occupied = [], formId, hidePosition = false, fields = [], children }) {
  const name = item.group || item.name;
  const fixedPosition = presetPosition(name, formId);
  const update = (key, value) => onChange({ ...item, ...(fixedPosition ? { position: fixedPosition } : {}), [key]: value });
  const positions = item.positions || [];
  const pdc = isPdc(item);
  const [offset, setOffset] = useState(0);
  const total = Number.isSafeInteger(Number(pdcTotal)) ? Math.max(0, Number(pdcTotal)) : 0;
  const pageSize = 12;
  const pageStart = Math.min(offset, Math.max(0, Math.floor((total - 1) / pageSize) * pageSize));
  return <View style={{ backgroundColor: theme.surface, padding: 5, borderWidth: 1, borderColor: theme.border, borderRadius: 8, marginVertical: 4 }}>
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
    </> : !hidePosition && editableAccessoryPosition(formId, name) && <SmartInput label="Poziție" value={item.position || ''} catalog="component-position" entries={['Stânga', 'Dreapta', 'Centru']} onChangeText={value => update('position', value)} />}
    {children}
    <AccessoryFields fields={fields} item={item} onChange={update} />
    <CodeList values={item.codes} onChange={value => update('codes', value)} entries={codeEntries} entryLabel={item.name} />
    <PhotoManager photos={item.photos} parentPhotos={parentPhotos} onRemoveItem={onRemove} onChange={value => update('photos', value)} />
  </View>;
}
