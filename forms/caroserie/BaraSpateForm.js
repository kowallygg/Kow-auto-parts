import React from 'react';
import BodyworkFields from './BodyworkFields';
import { bumperTypes } from '../../config/bumper';
import { fold } from '../../domain/inventory';

export const schema = {
  id: 'bara_spate',
  states: ['Completă', 'Incompletă', 'Goală'],
  compatibility: true,
  fields: [{
    name: 'Tip bară', catalog: true, vehicle: true,
    options: make => ['Standard', ...(bumperTypes[fold(make) === 'vw' ? 'volkswagen' : fold(make)] || [])].filter((value, i, entries) => entries.indexOf(value) === i),
  }],
  yesNo: 'Mașină echipată cu cârlig de remorcă',
  extras: true,
  groups: [
    { title: 'Electronică', items: ['Senzori parcare PDC', 'Senzori Park Assist', 'Radar lateral stânga', 'Radar lateral dreapta',
      'Radar trafic transversal spate', 'Senzori avertizare coliziune spate', 'Cameră 360° spate', 'Senzor deschidere portbagaj cu piciorul',
      'Antenă Keyless', 'Instalație electrică', 'Modul electronic'] },
    { title: 'Iluminare', items: ['Catadioptru stânga', 'Catadioptru dreapta', 'Iluminare număr înmatriculare'] },
    { title: 'Difuzoare și evacuare', items: ['Difuzor bară spate', 'Spoiler inferior', 'Ornament evacuare'] },
    { title: 'Remorcare', items: ['Capac cârlig remorcare'] },
    { title: 'Estetică', items: ['Bandou bară spate', 'Ornament cromat'] },
    { title: 'Suporturi și protecții', items: ['Absorbant impact (polistiren)', 'Armătură bară spate', 'Suport lateral stânga', 'Suport lateral dreapta',
      'Suport central', 'Scut inferior bară spate', 'Ghidaje laterale'] },
  ],
};

export default function BaraSpateForm(props) {
  return <BodyworkFields {...props} schema={schema} />;
}
