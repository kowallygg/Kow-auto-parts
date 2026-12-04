import React, { useState } from 'react';
import { ScrollView } from 'react-native';
import { Text, TextInput, View } from './components/Chrome';
import InventoryCard, { Info, Price, Status } from './components/InventoryCard';
import { theme } from './config/theme';
import { qrOf, stockSummary } from './domain/inventory';
import { getPartSearchMatches, matchesPart } from './partSearch';

export default function StockScreen({ stockParts = [], onOpenPart }) {
  const [query, setQuery] = useState('');
  const visible = stockParts.filter(part => matchesPart(part, query));
  const { values, quantity } = stockSummary(visible);
  return <View style={{ flex: 1, backgroundColor: theme.background, paddingHorizontal: 8, gap: 7 }}>
    <TextInput placeholder="Caută piesă, OEM, senzor, grilă..." accessibilityLabel="Caută în stoc" value={query} onChangeText={setQuery}
      autoCorrect={false} autoCapitalize="none" returnKeyType="search" search />
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 5, paddingHorizontal: 4 }}>
      <Text>Total piese: {quantity}</Text>
      <Text>Valoare stoc: <Text style={{ color: '#FF626A', fontWeight: '800' }}>
        {Object.entries(values).map(([currency, value]) => `${value.toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`).join(' · ') || '0,00 RON'}
      </Text></Text>
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingBottom: 9 }}>
      {!visible.length && <Text style={{ padding: 12 }}>{stockParts.length ? 'Nu am găsit nicio piesă.' : 'Nu există piese active în stoc.'}</Text>}
      {visible.map(part => <InventoryCard key={part.id} part={part} quantity={part.quantity ?? 1} onOpen={() => onOpenPart?.(part)}
        side={<Price label="Preț vânzare">{part.price}</Price>}
        footer={<View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 5 }}>
          <Info icon="scan">{'QR: ' + qrOf(part)}</Info>
          <Info icon="pin" color={theme.ruby}>{part.location || 'Locație nespecificată'}</Info>
          <Status>În stoc</Status>
        </View>}>
        {!!part.producerCode && <Info icon="barcode">{'Producător: ' + part.producerCode}</Info>}
        {!!(part.baraFata?.colorCode || part.colorCode) && <Info icon="barcode">{'Cod vopsea: ' + (part.baraFata?.colorCode || part.colorCode)}</Info>}
        {!!query.trim() && getPartSearchMatches(part, query).map((match, index) =>
          <Text key={index} style={{ color: theme.mutedInk }}>Cod găsit: {match.value}{match.component ? ` · Componentă: ${match.component}` : ` · ${match.label}`}</Text>)}
      </InventoryCard>)}
    </ScrollView>
  </View>;
}
