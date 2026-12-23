import React from 'react';
import { Button, View } from './Chrome';
import { FormCard, FormCheckbox } from './SpecialFormFields';
import SmartInput from './SmartInput';
import { theme } from '../config/theme';

export default function DynamicFields({ fields, values = {}, onChange }) {
  if (!fields.length) return null;
  return <FormCard>{fields.map(field => {
    const label = field.label + (field.required ? ' *' : '');
    const value = values[field.id];
    const set = next => onChange({ ...values, [field.id]: next });
    if (field.type === 'checkbox') return <FormCheckbox key={field.id} label={label} checked={value === true} onPress={() => set(!value)} />;
    if (['select', 'multiselect'].includes(field.type)) return <FormCard key={field.id} title={label}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
        {field.options.map(option => {
          const selected = field.type === 'select' ? option === value : value?.includes(option);
          return <Button key={option} title={option} color={selected ? theme.success : undefined} onPress={() => set(
            field.type === 'select' ? (selected ? '' : option)
              : selected ? value.filter(item => item !== option) : [...(value || []), option])} />;
        })}
      </View>
    </FormCard>;
    return <SmartInput key={field.id} label={label} value={String(value ?? '')} catalog={field.remember ? 'field/' + field.id : undefined}
      keyboardType={field.type === 'number' ? 'decimal-pad' : 'default'} onChangeText={set} />;
  })}</FormCard>;
}
