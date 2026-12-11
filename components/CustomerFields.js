import React, { useState } from 'react';
import { Pressable, Text, View } from './Chrome';
import SmartInput from './SmartInput';
import { theme } from '../config/theme';
import { customerSuggestions } from '../domain/customers';

export default function CustomerFields({ sales = [], name, phone, onName, onPhone }) {
  const [field, setField] = useState('');
  const suggestions = customerSuggestions(sales, field === 'phone' ? phone : name, field);
  const suggest = key => setField(key);
  return <View style={{ gap: 5 }}>
    <SmartInput label="Client" value={name} onChangeText={value => { onName(value); suggest('name'); }} onFocus={() => suggest('name')} />
    <SmartInput label="Telefon client" value={phone} onChangeText={value => { onPhone(value); suggest('phone'); }} onFocus={() => suggest('phone')} keyboardType="phone-pad" />
    {!!field && suggestions.map(item => <Pressable key={JSON.stringify([item.name, item.phone])} accessibilityRole="button"
      style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 12, backgroundColor: theme.surface }}
      onPress={() => { onName(item.name); onPhone(item.phone); setField(''); }}>
      <Text>{[item.name, item.phone].join(' · ')}</Text>
    </Pressable>)}
  </View>;
}
