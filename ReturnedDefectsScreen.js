import { Highlight } from './components/PartSearchHighlight';
import PageScroll from './components/PageScroll';
import InventoryCard, { Info, Status } from './components/InventoryCard';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import { Button, Text, View } from './components/Chrome';
import SmartInput from './components/SmartInput';
import { PhotoGallery } from './components/PhotoManager';
import { allPartPhotos, qrOf } from './domain/inventory';
import { matchesPart } from './partSearch';
import { theme } from './config/theme';

export default function ReturnedDefectsScreen({ items, onDelete, onRestock }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const visible = items.filter(item => matchesPart(item.part, query));
  return <PageScroll keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 14, gap: 10 }}>
    <SmartInput placeholder="Caută cod, QR sau nume" search value={query} onChangeText={setQuery} />
    {!visible.length && <Text>Nicio piesă defectă returnată.</Text>}
    {visible.map(item => <InventoryCard key={item.id} part={item.part} query={query} searchVisible={selected === item.id ? [
      { label: 'Cod QR', value: qrOf(item.part) }, { label: 'Locație', value: item.part.location },
      { label: 'Cod producător', value: item.part.producerCode },
    ] : []} onOpen={() => setSelected(selected === item.id ? null : item.id)}
      footer={<>
        <Button title="Adaugă din nou în stoc" color={theme.success} onPress={() => onRestock(item.part)} />
        {selected === item.id && <PhotoGallery photos={allPartPhotos(item.part)} />}
        <Button title="Șterge definitiv" color={theme.danger} onPress={() => Alert.alert('Șterge definitiv piesa?', item.part.partName, [
          { text: 'Renunță', style: 'cancel' }, { text: 'Șterge', style: 'destructive', onPress: async () => {
            try { await onDelete(item.id); } catch (error) { Alert.alert('Ștergerea a eșuat', error.message); }
          } },
        ])} />
      </>}>
      <Status defect>Defectă</Status>
      <Text style={{ fontSize: 12 }}>Motiv: {item.reason || item.part.returns?.at(-1)?.reason || item.part.defectDetails || '—'}</Text>
      <Info icon="calendar">{item.date?.slice(0, 10)}</Info>
      {selected === item.id && <>
        <Info icon="scan">QR: <Highlight value={qrOf(item.part)} query={query} compact /></Info>
        <Info icon="pin">{item.part.location && <Highlight value={item.part.location} query={query} />}</Info>
        <Text>{item.part.producerCode ? <><Highlight value={item.part.producerCode} query={query} compact />{' · '}</> : null}
          {[item.part.lotName || item.part.lotId, item.part.quantity != null ? item.part.quantity + ' buc.' : ''].filter(Boolean).join(' · ')}
        </Text>
      </>}
    </InventoryCard>)}

  </PageScroll>;
}
