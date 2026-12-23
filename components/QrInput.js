import React from 'react';
import { Text, TextInput, View } from './Chrome';
import { theme } from '../config/theme';
import { Keyboard } from 'react-native';
import { qrPrefix } from '../domain/qr';

export default function QrInput({ label, value = '', onChangeText, search = false, onConfirm }) {
  const prefixed = /^KOW-[0-9]*$/i.test(value);
  const legacy = !!value && !prefixed;
  return <View style={{ flex: 1, position: 'relative' }}>
    <TextInput accessibilityLabel={label} placeholder={legacy ? label : '1–99999999'}
      value={prefixed ? value.slice(qrPrefix.length) : value}
      autoCapitalize="none" autoCorrect={false} keyboardType={search ? 'default' : 'number-pad'}
      focusLast={!!onConfirm} onSubmitEditing={onConfirm ? () => { if (onConfirm(value)) Keyboard.dismiss();
        return false; } : undefined}
      leadingLabel={legacy ? undefined : qrPrefix}
      onChangeText={text => {
        if (!text) onChangeText('');
        else if (search && !/^\d+$/.test(text)) onChangeText(text);
        else if (/^\d+$/.test(text)) onChangeText(qrPrefix + text);
      }} />
    {legacy && !search && <Text style={{ color: theme.mutedInk }}>Cod existent</Text>}
  </View>;
}
