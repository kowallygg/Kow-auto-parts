import React from 'react';
import TrimSet, { trimPositions } from './TrimSet';
export const schema = {
  id: 'ornament', managedPositions: true, attributesPerPosition: true, noStatus: true,
  fields: [{ name: 'Tip ornament', catalog: true, options: ['Ornament exterior geam', 'Ornament stâlp ușă', 'Ornament aripă',
    'Ornament bară', 'Ornament portbagaj / hayon', 'Ornament prag', 'Ornament grilă', 'Ornament capotă', 'Ornament evacuare'] }],
  attributes: ['Cromat', 'Negru lucios', 'Negru mat', 'Aluminiu satinat'],
  positions: data => trimPositions(data.fields?.['Tip ornament']),
};
export default function OrnamentExteriorForm(props) { return <TrimSet {...props} schema={schema} />; }
