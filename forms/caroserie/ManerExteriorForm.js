import React from 'react';
import BodyworkFields from './BodyworkFields';
import PositionSet, { fourSides } from './PositionSet';

const attributes = ['Keyless Entry', 'Iluminare integrată', 'Orificiu pentru butuc cheie', 'Senzor tactil',
  'Buton închidere / deschidere', 'Cromat', 'Vopsit în culoarea caroseriei'];
const handleSchema = { id: 'maner', noStatus: true, extras: true, attributes,
  groups: [{ title: 'Dotări', items: ['Butuc cheie', 'Capac butuc'] }] };
export const schema = { id: 'maner', facelift: true, managedPositions: true, noStatus: true,
  fields: [{ name: 'Configurație uși', options: ['2', '4'] }],
  positions: data => fourSides.slice(0, data.fields?.['Configurație uși'] === '4' ? 4 : 2),
};
export default function ManerExteriorForm(props) {
  return <BodyworkFields {...props} schema={schema} renderExtra={args =>
    <PositionSet {...args} options={schema.positions(args.data)} renderDetails={(item, update) =>
      <BodyworkFields value={item} schema={handleSchema} photos={item.photos} stockParts={props.stockParts}
        onChange={next => update({ flags: next.flags, components: next.components })} />} />} />;
}
