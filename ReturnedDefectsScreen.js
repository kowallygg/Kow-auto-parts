import React, { useState } from 'react';
import { Alert, ScrollView } from 'react-native';
import { Button, Text, View } from './components/Chrome';
import SmartInput from './components/SmartInput';
import { PhotoGallery } from './components/PhotoManager';
import { allPartPhotos, qrOf } from './domain/inventory';
import { matchesPart } from './partSearch';
import { theme } from './config/theme';

export default function ReturnedDefectsScreen({ items, onDelete }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const visible = items.filter(item => matchesPart(item.part, query));
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 14, gap: 10 }}>
    <SmartInput label="Caută cod, QR sau nume" value={query} onChangeText={setQuery} />
    {!visible.length && <Text>Nicio piesă defectă returnată.</Text>}
    {visible.map(item => <View key={item.id} style={{ gap: 7, padding: 12, borderRadius: 16, backgroundColor: theme.surface }}>
      <Button title={item.part.partName} onPress={() => setSelected(selected === item.id ? null : item.id)} />
      <Text style={{ color: theme.danger }}>PIESĂ RETURNATĂ · {item.date?.slice(0, 10)}</Text>
      <Text>QR: {qrOf(item.part)} · {item.part.quantity} buc.</Text>
      {selected === item.id && <>
        <Text>Motiv: {item.reason || item.part.returns?.at(-1)?.reason || item.part.defectDetails || '—'}</Text>
        <Text>{[item.part.carMake, item.part.carModel, item.part.oemCode, item.part.producerCode, item.part.lotName || item.part.lotId, item.part.location].filter(Boolean).join(' · ')}</Text>
        <PhotoGallery photos={allPartPhotos(item.part)} />
        <Button title="Șterge definitiv" color={theme.danger} onPress={() => Alert.alert('Șterge definitiv piesa?', item.part.partName, [
          { text: 'Renunță', style: 'cancel' }, { text: 'Șterge', style: 'destructive', onPress: async () => {
            try { await onDelete(item.id); } catch (error) { Alert.alert('Ștergerea a eșuat', error.message); }
          } },
        ])} />
      </>}
    </View>)}
  </ScrollView>;
}
