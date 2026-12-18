import React from 'react';
import BodyworkFields from './BodyworkFields';

export const schema = {
  id: 'carenaj', facelift: true, extras: true,
  groups: [
    { title: 'Secțiuni carenaj', items: [{ name: 'Spre față', hidePosition: true }, { name: 'Spre spate', hidePosition: true }] },
    { title: 'Dotări', items: ['Conductă răcire frâne', 'Capac acces becuri far'] },
  ],
};

export default function CarenajRoataForm(props) {
  return <BodyworkFields {...props} schema={schema} />;
}
