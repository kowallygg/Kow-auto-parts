import React, { useState } from 'react';
import { Image, Modal } from 'react-native';
import { Button, Text, View } from './components/Chrome';
import InventoryCard, { Info } from './components/InventoryCard';
import PageScroll from './components/PageScroll';
import { theme } from './config/theme';

export default function DePostat({ drafts, onOpen }) {
  const [zoom, setZoom] = useState(null);
  return <PageScroll contentContainerStyle={{ padding: 10, gap: 8, backgroundColor: theme.background }}>
    {!drafts.length && <Text>Nu există ciorne de publicat.</Text>}
    {drafts.map(item => <InventoryCard key={item.id} part={item} quantity={item.quantity} photoAction={setZoom}
      footer={<Button title="Editează ciorna" onPress={() => onOpen(item)} />}>
      <Info icon="scan">{'QR părinte: ' + (item.parentQr || '—')}</Info>
      <Info icon="pin">{item.location}</Info>
    </InventoryCard>)}
    {zoom && <Modal onRequestClose={() => setZoom(null)}>
      <View style={{ flex: 1, backgroundColor: theme.background, padding: 10 }}>
        <Button title="Închide" onPress={() => setZoom(null)} />
        <Image source={{ uri: zoom }} style={{ flex: 1 }} resizeMode="contain" />
      </View>
    </Modal>}
  </PageScroll>;
}
