import React from 'react';
import TrimSet, { trimPositions } from './TrimSet';
export const schema = {
  id: 'bandou', managedPositions: true, attributesPerPosition: true, noStatus: true,
  fields: [{ name: 'Tip bandou', catalog: true, options: ['Bandou ușă', 'Bandou aripă', 'Bandou bară față', 'Bandou bară spate', 'Bandou portbagaj / hayon'] }],
  attributes: ['Facelift', 'Non-Facelift', 'Cromat', 'Plastic nevopsit', 'Vopsit în culoarea caroseriei'],
  positions: data => trimPositions(data.fields?.['Tip bandou']),
};
export default function BandouForm(props) { return <TrimSet {...props} schema={schema} />; }
