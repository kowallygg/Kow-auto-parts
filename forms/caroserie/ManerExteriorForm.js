import React from 'react';
import BodyworkFields from './BodyworkFields';
import { Alert } from 'react-native';
import PositionSet from './PositionSet';
import DoorPositionFields from '../../components/DoorPositionFields';
import { doorPosition, doorPositions, hasHandleDetails, linkHandlePositions, compatibilityPositions } from '../../domain/positionCompatibility';
import { identity } from '../../domain/inventory';

const attributes = ['Keyless Entry', 'Iluminare integrată', 'Orificiu pentru butuc cheie', 'Senzor tactil',
  'Buton închidere / deschidere', 'Cromat', 'Vopsit în culoarea caroseriei'];
const handleSchema = { id: 'maner', noStatus: true, extras: true, attributes,
  groups: [{ title: 'Dotări', items: ['Butuc cheie', 'Capac butuc'] }] };
export const schema = { id: 'maner', facelift: true, managedPositions: true, noStatus: true,
  positions: () => doorPositions,
};
export default function ManerExteriorForm(props) {
  const fixedSlot = props.value?.individualHandleSlot;
  return <BodyworkFields {...props} schema={schema} renderExtra={args => {
    const members = args.data.components || [];
    const put = components => args.onChange({ components: components.map(item => {
      const incoming = components.filter(other => other !== item && other.positionCompatibility?.includes(item.slot)).map(other => other.slot);
      return { ...item, positionCompatibility: compatibilityPositions(item.slot, [...(item.positionCompatibility || []), ...incoming]) };
    }) });
    return <PositionSet {...args} onChange={({ components }) => put(components)} doorLayout fixedSlot={fixedSlot}
      options={fixedSlot ? [fixedSlot] : doorPositions}
      renderAfterCodes={item => <DoorPositionFields physical={item.slot} values={item.positionCompatibility}
        onToggle={(position, enabled) => {
          const destination = members.find(other => doorPosition(other.slot) === position);
          const apply = () => args.onChange({ components: linkHandlePositions(members, item.id, position, enabled, identity) });
          if (enabled && destination && hasHandleDetails(item) && hasHandleDetails(destination)) {
            Alert.alert('Înlocuiești detaliile mânerului?', position, [
              { text: 'Anulează', style: 'cancel' }, { text: 'Copiază', onPress: apply },
            ]);
          } else apply();
        }} />}
      renderDetails={(item, update) =>
        <BodyworkFields value={item} schema={handleSchema} photos={item.photos} stockParts={props.stockParts}
          onChange={next => update({ flags: next.flags, components: next.components })} />} />;
  }} />;
}
