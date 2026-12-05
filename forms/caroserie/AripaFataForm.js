import React from 'react';
import BodyworkFields from './BodyworkFields';

export const schema = {
  id: 'aripa_fata', extras: true, compatibility: true,
  fields: [
    { name: 'Material', options: ['Plastic', 'Metal', 'Aluminiu'] },
    { name: 'Tip aripă', options: ['Standard', 'Sport', 'Lățită'], catalog: true },
  ],
  groups: [
    { title: 'Electronică și iluminare', items: ['Semnalizator lateral', 'Cameră laterală', 'Side Marker'] },
    { title: 'Estetică și ventilație', items: ['Grilă / ornament ventilație', 'Emblemă', 'Bandou aripă', 'Ornament cromat', 'Conductă de aer'] },
    { title: 'Suporturi', items: ['Suport', 'Suport prindere bară'] },
  ],
};

export default function AripaFataForm(props) {
  return <BodyworkFields {...props} schema={schema} />;
}
