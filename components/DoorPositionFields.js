import React from 'react';
import { Text, View } from './Chrome';
import { FormCheckbox } from './SpecialFormFields';
import { compatibilityPositions, doorPosition, doorPositions } from '../domain/positionCompatibility';

export function DoorPositionGrid({ positions = doorPositions, selected, onToggle, locked, disabled }) {
  return <View style={{ flexDirection: 'row', gap: 5 }}>
    {[[doorPositions[0], doorPositions[2]], [doorPositions[1], doorPositions[3]]].map(column =>
      <View key={column[0]} style={{ flex: 1 }}>{column.filter(position => positions.includes(position)).map(position =>
        <FormCheckbox key={position} label={position} checked={selected.includes(position)}
          disabled={disabled || locked === position} onPress={() => onToggle(position)} />)}</View>)}
  </View>;
}

export default function DoorPositionFields({ physical, values, onChange, onToggle }) {
  const own = doorPosition(physical);
  const selected = compatibilityPositions(own, values);
  return <View>
    <Text style={{ fontWeight: '700' }}>Compatibil și cu</Text>
    <DoorPositionGrid selected={selected} locked={own} onToggle={position => {
      const enabled = !selected.includes(position);
      if (onToggle) onToggle(position, enabled);
      else onChange(enabled ? [...selected, position] : selected.filter(item => item !== position));
    }} />
  </View>;
}
