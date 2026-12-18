import React from 'react';
import BodyworkFields, { mirrorFlags } from './BodyworkFields';

export const schema = { id: 'oglinzi', facelift: true, attributes: mirrorFlags };

export default function OglinziForm(props) {
  return <BodyworkFields {...props} schema={schema} />;
}
