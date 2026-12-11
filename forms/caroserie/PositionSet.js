import { DoorPositionGrid } from '../../components/DoorPositionFields';
import React from 'react';
import { Button, Text, View } from '../../components/Chrome';
import { FormCard, FormCheckbox } from '../../components/SpecialFormFields';
import { CodeList } from '../../components/ComponentForm';
import PhotoManager from '../../components/PhotoManager';
import { identity } from '../../domain/inventory';
import { theme } from '../../config/theme';

export const lateral = (prefix = '') => ['Stânga', 'Dreapta'].map(side => prefix ? `${prefix} ${side.toLowerCase()}` : side);
export const fourSides = [...lateral('Față'), ...lateral('Spate')];

export default function PositionSet({ options, data, onChange, photos, codes, allowComplete, renderDetails, renderAfterCodes, doorLayout, fixedSlot }) {
  const members = data.components || [];
  const selected = members.filter(item => item.slot && options.includes(item.slot));
  const make = slot => ({ id: identity(), slot, name: slot, position: slot, codes: [], producerCodes: [], photos: [] });
  const put = components => onChange({ components });
  const toggle = slot => put(selected.some(item => item.slot === slot) ? members.filter(item => item.slot !== slot) : [...members, make(slot)]);
  if (!options.length) return null;
  return <FormCard title="Poziții disponibile">
    <Text>{selected.length} / {options.length}</Text>
    {allowComplete && <FormCheckbox label="Set complet" checked={selected.length === options.length}
      onPress={() => put(selected.length === options.length ? members.filter(item => !options.includes(item.slot))
        : [...members, ...options.filter(slot => !selected.some(item => item.slot === slot)).map(make)])} />}
    {doorLayout ? <DoorPositionGrid positions={fixedSlot ? undefined : options} selected={selected.map(item => item.slot)} onToggle={toggle} disabled={!!fixedSlot} /> :
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
      {options.map(slot => <View key={slot} style={{ width: '48%' }}>
        <FormCheckbox label={slot} checked={selected.some(item => item.slot === slot)}
          onPress={() => toggle(slot)} />
      </View>)}
    </View>}
    {selected.map(item => {
      const update = patch => put(members.map(other => other.id === item.id ? { ...other, ...patch } : other));
      return <View key={item.id} style={{ borderTopWidth: 1, borderColor: theme.border }}>
        <Text style={{ fontWeight: '700' }}>{item.slot}</Text>
        <CodeList label="Cod OEM" values={item.codes} onChange={codes => update({ codes })} entries={codes} />
        <CodeList label="Cod producător" values={item.producerCodes} onChange={producerCodes => update({ producerCodes })} entries={codes} />
        {renderAfterCodes?.(item, update)}
        <PhotoManager photos={item.photos} parentPhotos={photos} onChange={photos => update({ photos })} />
        {renderDetails?.(item, update)}
      </View>;
    })}
  </FormCard>;
}
