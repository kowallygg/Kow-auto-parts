import React from 'react';
import BodyworkFields from './BodyworkFields';

export const schema = {
  id: 'trapa_panoramic', extras: true,
  fields: [{ name: 'Tip trapă / plafon', options: ['Trapă electrică', 'Plafon panoramic fix', 'Plafon panoramic cu deschidere'] }],
  groups: [{ title: 'Dotări', items: ['Motor deschidere geam', 'Parasolar manual', 'Parasolar electric', 'Modul electronic'] }],
};

export default function TrapaPanoramicForm(props) {
  return <BodyworkFields {...props} schema={schema} />;
}
