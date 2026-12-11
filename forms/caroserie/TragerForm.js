import React from 'react';
import BodyworkFields from './BodyworkFields';
export const schema = {
  id: 'trager', facelift: true, extras: true, masculine: true,
  fields: [{ name: 'Material', options: ['Plastic', 'Metal', 'Aluminiu', 'Compozit (plastic + metal)'] }],
  groups: [
    { title: 'Radiatoare și răcire', items: ['Radiator apă', 'Radiator climă', 'Intercooler', 'Radiator ulei motor', 'Radiator ulei cutie viteze',
      'Radiator răcire suplimentar', 'Electroventilator', 'Carcasă electroventilator', 'Clapete active radiator', 'Motor clapete active', 'Conducte aer', 'Furtunuri răcire'] },
    { title: 'Prinderi și structură', items: ['Armătură bară față', 'Absorbant impact', 'Suport far stânga', 'Suport far dreapta', 'Suport radiator',
      'Broască capotă', 'Cablu deschidere capotă', 'Suporturi laterale', 'Suport central'] },
    { title: 'Electronică și accesorii', items: ['Claxon', 'Senzor temperatură exterioară', 'Senzor impact', 'Instalație electrică'] },
  ],
};
export default function TragerForm(props) { return <BodyworkFields {...props} schema={schema} />; }
