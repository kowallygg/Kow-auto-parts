import { speakerField } from '../../config/accessoryFields';
import React from 'react';
import BodyworkFields, { materials, mirrorFlags } from './BodyworkFields';

const glass = ['Dublu', 'Acustic', 'Fumuriu', 'Atermic'];
export const schema = {
  id: 'usa', extras: true, facelift: true,
  fields: [{ name: 'Material', options: materials }],
  attributes: ['Geam fără ramă', 'Ușă culisantă', 'Deschidere electrică'],
  groups: [
    { title: 'Prindere și închidere', items: ['Balama superioară', 'Balama inferioară', 'Limitator ușă', { name: 'Broască ușă', positionCompatibility: true, flags: ['Soft Close'] },
      { name: 'Mâner exterior', positionCompatibility: true, flags: ['Keyless', 'Iluminare', 'Orificiu pentru butuc', 'Butuc cheie inclus', 'Cablu deschidere inclus'] },
      'Senzor Keyless', 'Antenă Keyless'] },
    { title: 'Geamuri', items: [{ name: 'Geam mobil', flags: glass }, { name: 'Geam fix', flags: glass },
      'Macara geam', 'Motor macara geam', 'Cheder geam', 'Ornament exterior geam', 'Ornament interior geam'] },
    { title: 'Electronică', items: ['Modul electronic ușă', 'Instalație electrică', 'Senzor impact lateral', 'Airbag lateral'] },
    { title: 'Audio', items: ['Difuzor normal', 'Difuzor bass', 'Difuzor medii', 'Tweeter'].map(name => ({ name, fields: [speakerField] })) },
    { title: 'Exterior și finisaje', items: [{ name: 'Oglindă exterioară completă', flags: [...mirrorFlags, 'Reglaj manual'] },
      { name: 'Față de ușă', attribute: true }, 'Bandou exterior', 'Ornament cromat'] },
  ],
};

export default function UsaForm(props) {
  return <BodyworkFields {...props} schema={schema} />;
}
