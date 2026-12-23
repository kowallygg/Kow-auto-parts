import React from 'react';
import BodyworkFields from './BodyworkFields';
import PositionSet, { lateral } from './PositionSet';
import { lightFields, lightMakers } from './lights';

const outer = 'Stop exterior – pe aripă';
const inner = 'Stop interior – pe hayon';
export const schema = {
  id: 'stopuri', extras: true, facelift: true, oemFlag: true, managedPositions: true,
  fields: [
    ...lightFields('stop', [...lightMakers, 'Odelo', 'Olsa', 'Koito', 'Stanley Electric'],
      ['Stop cu becuri clasice', 'Stop LED parțial (becuri + LED)', 'Full LED', 'OLED', 'Digital OLED', 'Stop cu fibră optică / ghiduri luminoase']),
    { name: 'Montaj', options: [outer, inner, 'Stop frână', 'Stop central', 'Stop montat în bară spate'] },
    { name: 'Configurație stopuri', options: ['2', '4'], visible: data => [outer, inner].includes(data.fields?.Montaj) },
  ],
  attributes: ['Lumini de poziție cu bec', 'Lumini de poziție LED', 'Lumini de frână cu bec', 'Lumini de frână LED', 'Semnalizare cu bec',
    'Semnalizare LED', 'Semnalizare dinamică', 'Marșarier cu bec', 'Marșarier LED', 'Ceață spate cu bec', 'Ceață spate LED',
    'Side Marker', 'Animație la pornire / oprire', 'Semnătură luminoasă configurabilă', 'Interior negru', 'Interior cromat'],
  groups: [{ title: 'Dotări', items: ['Suport becuri / Soclu complet'] }],
  positions: data => data.fields?.['Configurație stopuri'] === '4' && [outer, inner].includes(data.fields?.Montaj)
    ? [...lateral('Aripă'), ...lateral('Hayon')] : data.fields?.Montaj === outer ? lateral('Aripă') : data.fields?.Montaj === inner ? lateral('Hayon') : [],
};
export default function StopuriForm(props) {
  return <BodyworkFields {...props} schema={schema} renderExtra={args =>
    <PositionSet {...args} options={schema.positions(args.data)} allowComplete />} />;
}
