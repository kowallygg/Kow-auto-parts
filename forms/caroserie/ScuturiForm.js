import React from 'react';
import BodyworkFields from './BodyworkFields';

export const schema = {
  id: 'scuturi', facelift: true,
  fields: [{ name: 'Tip scut', catalog: true, options: ['Scut motor', 'Scut cutie viteze', 'Scut podea', 'Scut bară față', 'Scut bară spate'] }],
  sections: { when: { field: 'Tip scut', value: 'Scut bară față' }, names: ['Central', 'Colțar stânga', 'Colțar dreapta'] },
};

export default function ScuturiForm(props) {
  return <BodyworkFields {...props} schema={schema} />;
}
