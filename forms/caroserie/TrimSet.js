import React from 'react';
import BodyworkFields from './BodyworkFields';
import PositionSet, { fourSides, lateral } from './PositionSet';
import { FormCheckbox } from '../../components/SpecialFormFields';
import SmartInput from '../../components/SmartInput';
import { IconButton, View } from '../../components/Chrome';

export const trimPositions = type => {
  if (['Ornament bară', 'Bandou bară față', 'Bandou bară spate'].includes(type)) return ['Stânga', 'Central', 'Dreapta'];
  if (['Ornament exterior geam', 'Ornament stâlp ușă', 'Ornament aripă', 'Bandou ușă', 'Bandou aripă'].includes(type)) return fourSides;
  if (type === 'Ornament prag') return lateral();
  return [];
};
export default function TrimSet({ schema, ...props }) {
  const [name, setName] = React.useState('');
  return <BodyworkFields {...props} schema={schema} renderExtra={args => {
    const custom = args.data.customSlots || [];
    const items = [...new Set([...schema.positions(args.data), ...custom])];
    const add = () => {
      const label = name.trim();
      if (!label || items.some(item => item.toLowerCase() === label.toLowerCase())) return;
      args.onChange({ customSlots: [...custom, label] }); setName('');
    };
    return <>
      <PositionSet {...args} options={items} renderDetails={(item, update) => schema.attributes.map(flag =>
        <FormCheckbox key={flag} label={flag} checked={!!item.flags?.[flag]}
          onPress={() => update({ flags: { ...item.flags, [flag]: !item.flags?.[flag] } })} />)} />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}><SmartInput label="Poziție proprie" value={name} onChangeText={setName} /></View>
        <IconButton label="Adaugă poziție" icon="add" onPress={add} />
      </View>
    </>;
  }} />;
}
