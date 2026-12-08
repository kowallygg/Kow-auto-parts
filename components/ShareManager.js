import AppHeader from './AppHeader';
import { Button, Pressable, Text, View } from './Chrome';
import React, { useState } from 'react';
import { Alert, Modal, ScrollView } from 'react-native';
import { flattenComponents } from '../domain/componentTree';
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

export default function ShareManager({ part, donor, onClose, ensemble }) {
  const [selected, setSelected] = useState([]);
  const options = unitsOf(part).flatMap(unit => flattenComponents(unit.components).map(item => ({ key: `${unit.id}/${item.id}`, item, unit: unit.label })));
  const send = async () => {
    if (await sendOnWhatsApp(part, donor, options.filter(option => selected.includes(option.key)).map(option => option.item))) onClose();
  };
  return <Modal animationType="slide" onRequestClose={onClose}>
    <AppHeader title={ensemble ? 'Trimite selecție de piese' : 'Trimite doar accesoriu'} onBack={onClose} />
    <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 10, flexGrow: 1, backgroundColor: theme.background }}>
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
