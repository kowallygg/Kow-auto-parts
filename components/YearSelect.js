import React, { useState } from 'react';
import { FlatList, Modal } from 'react-native';
import AppHeader from './AppHeader';
import { Button, Pressable, Text, View } from './Chrome';
import Icon from './Icon';
import { theme } from '../config/theme';
import { yearLabel, yearOptions } from '../domain/years';

export default function YearSelect({ label, value, onChange, multiple = false }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState([]);
  const selected = multiple ? (value || []).map(String) : value ? [String(value)] : [];
  const display = multiple ? yearLabel(selected) : selected[0];
  const options = [...new Set([...selected.filter(year => !yearOptions.includes(year)), ...yearOptions])];
  if (!multiple) options.unshift('');

  return <View style={{ marginVertical: 3 }}>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityValue={{ text: display || 'Nespecificat' }}
      style={{ minHeight: 44, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 8,
        borderRadius: 16, backgroundColor: theme.surface }}
      onPress={() => { setPending(selected); setOpen(true); }}>
      <Text style={{ flex: 1, color: display ? theme.ink : theme.mutedInk }}>{display || label}</Text>
      <View style={{ zIndex: 1 }}><Icon name="chevron" size={16} color={theme.ink} /></View>
    </Pressable>
    {open && <Modal onRequestClose={() => setOpen(false)}>
      <View style={{ flex: 1, backgroundColor: theme.background, padding: 12 }}>
        <AppHeader title={label} onBack={() => setOpen(false)} />
        <FlatList data={options} extraData={pending} keyExtractor={item => item || 'empty'} renderItem={({ item }) => {
          const checked = pending.includes(item);
          return <Pressable accessibilityRole={multiple ? 'checkbox' : 'button'} accessibilityState={{ selected: checked, ...(multiple ? { checked } : {}) }}
            onPress={() => {
              if (multiple) setPending(current => current.includes(item) ? current.filter(year => year !== item) : [...current, item]);
              else { onChange(item); setOpen(false); }
            }}
            style={{ minHeight: 46, borderRadius: 16, marginVertical: 3, paddingHorizontal: 10, backgroundColor: checked ? theme.successSurface : theme.surface, justifyContent: 'center', borderBottomWidth: 1, borderColor: theme.border }}>
            <Text>{checked && multiple ? '✓ ' : ''}{item || 'Nespecificat'}</Text>
          </Pressable>;
        }} />
        {multiple && <Button title="Confirmă anii" onPress={() => {
          onChange([...pending].sort((a, b) => Number(a) - Number(b)));
          setOpen(false);
        }} />}
      </View>
    </Modal>}
  </View>;
}
