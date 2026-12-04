import AppHeader from './AppHeader';
import { Button, Pressable, Text, View } from './Chrome';
import React, { useState } from 'react';
import { FlatList, Modal } from 'react-native';
import { theme } from '../config/theme';

const years = Array.from({ length: 31 }, (_, index) => String(2030 - index));
export default function YearSelect({ label, value, onChange }) {
  const [open, setOpen] = useState(false);
  const options = ['', ...(value && !years.includes(String(value)) ? [String(value)] : []), ...years];
  return <View style={{ marginVertical: 4 }}>
    <Text style={{ color: theme.text, marginBottom: 4 }}>{label}</Text>
    <Button title={value ? String(value) : 'Alege anul'} color={theme.anthracite} onPress={() => setOpen(true)} />
    {open && <Modal onRequestClose={() => setOpen(false)}>
      <View style={{ flex: 1, backgroundColor: theme.background, padding: 12 }}>
        <AppHeader title={label} onBack={() => setOpen(false)} />
        <FlatList data={options} keyExtractor={item => item || 'empty'} renderItem={({ item }) =>
          <Pressable accessibilityRole="button" onPress={() => { onChange(item); setOpen(false); }} style={{ minHeight: 46, borderRadius: 16, marginVertical: 3, paddingHorizontal: 10, backgroundColor: theme.surface, justifyContent: 'center', borderBottomWidth: 1, borderColor: theme.border }}>
            <Text>{item || 'Nespecificat'}</Text>
          </Pressable>} />
      </View>
    </Modal>}
  </View>;
}
