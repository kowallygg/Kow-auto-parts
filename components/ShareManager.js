import React, { useState } from 'react';
import { Alert, Button, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { componentLabel, unitsOf } from '../domain/inventory';
import { makeListing } from '../domain/listing';
import { shareListing } from '../services/share';
import { theme } from '../config/theme';

export async function sendOnWhatsApp(part, donor, chosen) {
  try {
    await shareListing(makeListing(part, donor, chosen));
    return true;
  } catch (error) {
    Alert.alert('Partajarea nu a pornit', error.message);
    return false;
  }
}

export default function ShareManager({ part, donor, onClose }) {
  const [selected, setSelected] = useState([]);
  const options = unitsOf(part).flatMap(unit => unit.components.map(item => ({ key: `${unit.id}/${item.id}`, item, unit: unit.label })));
  const send = async () => {
    if (await sendOnWhatsApp(part, donor, options.filter(option => selected.includes(option.key)).map(option => option.item))) onClose();
  };
  return <Modal animationType="slide" onRequestClose={onClose}>
    <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 44, gap: 10, flexGrow: 1, backgroundColor: theme.background }}>
      <Button title="Închide" onPress={onClose} />
      <Text style={{ fontSize: 19, fontWeight: '700' }}>Trimite doar accesoriu</Text>
      {options.map(({ key, item, unit }) => {
        const checked = selected.includes(key);
        return <Pressable key={key} accessibilityRole="checkbox" accessibilityState={{ checked }}
          style={{ minHeight: 44, padding: 10, backgroundColor: checked ? theme.successSurface : theme.surface, borderRadius: 8 }}
          onPress={() => setSelected(current => checked ? current.filter(id => id !== key) : [...current, key])}>
          <Text>{componentLabel(item)} · {unit}</Text>
        </Pressable>;
      })}
      <Button title="Trimite pe WhatsApp" color={theme.success} disabled={!selected.length} onPress={send} />
    </ScrollView>
  </Modal>;
}
