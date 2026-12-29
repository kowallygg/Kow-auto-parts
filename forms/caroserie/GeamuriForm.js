import React from 'react';
import BodyworkFields from './BodyworkFields';

const type = 'Tip geam';
const front = ['Senzor ploaie', 'Senzor lumină', 'Senzor umiditate', 'Suport cameră frontală', 'Head-Up Display (HUD)',
  'Încălzire zonă ștergătoare', 'Bandă parasolar', 'Suport oglindă retrovizoare'];
export const schema = {
  id: 'geamuri', extras: true,
  fields: [{ name: type, catalog: true, options: ['Parbriz', 'Lunetă', 'Geam mobil ușă', 'Geam fix ușă', 'Geam lateral caroserie'] }],
  attributes: [
    'Geam dublu', 'Geam fumuriu', 'Geam încălzit',
    ...front.map(name => ({ name, when: { field: type, value: 'Parbriz' } })),
    { name: 'Antenă integrată', when: { field: type, values: ['Parbriz', 'Lunetă'] } },
  ],
};

export default function GeamuriForm(props) {
  return <BodyworkFields {...props} schema={schema} />;
}
