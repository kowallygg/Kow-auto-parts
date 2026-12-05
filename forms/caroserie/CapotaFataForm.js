import React from 'react';
import BodyworkFields, { materials } from './BodyworkFields';

export const schema = {
  id: 'capota', extras: true, facelift: true,
  fields: [{ name: 'Material', options: materials }],
  groups: [
    { title: 'Prindere și închidere', items: ['Balama stânga', 'Balama dreapta', { name: 'Balamale active (protecție pietoni)', attribute: true },
      'Amortizor capotă', 'Cârlig închidere'] },
    { title: 'Dotări', items: [
      { name: 'Duze spălare parbriz', flags: ['Duze încălzite', 'Furtunuri spălare'] },
      'Izolație fonică capotă', 'Emblemă', 'Grilă radiator',
    ] },
  ],
};

export default function CapotaFataForm(props) {
  return <BodyworkFields {...props} schema={schema} />;
}
