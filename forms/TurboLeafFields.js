import React from 'react';
import { FormCard } from '../components/SpecialFormFields';
import SmartInput from '../components/SmartInput';

export default function TurboLeafFields({ value, onChange }) {
  const update = (name, text) => onChange({ ...value, id: 'turbosuflanta', fields: { ...value?.fields, [name]: text } });
  return <FormCard>
    {['Poziție turbină', 'Tip turbină'].map(label => <SmartInput key={label} label={label}
      value={value?.fields?.[label] || ''} onChangeText={text => update(label, text)} />)}
    <SmartInput label="Observații turbină" multiline value={value?.fields?.Observații || ''}
      onChangeText={text => update('Observații', text)} />
  </FormCard>;
}
