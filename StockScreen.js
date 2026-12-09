import { DoorPositionGrid } from './components/DoorPositionFields';
import { matchesPosition } from './domain/positionCompatibility';
import { ensembleState } from './domain/ensemble';
import { Highlight } from './components/PartSearchHighlight';
import VehicleFields from './components/VehicleFields';
import PageScroll from './components/PageScroll';
import React, { useState } from 'react';
import { Button, Text, TextInput, View } from './components/Chrome';
import InventoryCard, { Info, Price, Status } from './components/InventoryCard';
import { theme } from './config/theme';
import { availableComponents, fold, qrOf, stockSummary } from './domain/inventory';
import { matchesPart } from './partSearch';

export default function StockScreen({ stockParts = [], onOpenPart, scopeLabel, assemblyStock = stockParts, showAccessoryRows = true }) {
  const [query, setQuery] = useState('');
  const [position, setPosition] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [[make, model], setVehicle] = useState(['', '']);
  const visible = stockParts.filter(part => (showAccessoryRows || !part.componentSource || !!query.trim()) && matchesPart(part, query) &&
    (matchesPosition(part, position) || availableComponents(part).some(item => matchesPosition(item, position))) &&
    (!fold(make) || fold(part.baraFata?.carMake || part.carMake) === fold(make)) &&
    (!fold(model) || fold(part.baraFata?.carModel || part.carModel) === fold(model)));
  const { values, quantity } = stockSummary(visible);
  return <PageScroll contentContainerStyle={{ backgroundColor: theme.background, paddingHorizontal: 8, gap: 8, paddingBottom: 9 }}>
    {!!scopeLabel && <Text style={{ fontWeight: '800' }}>{scopeLabel}</Text>}
    <View style={{ flexDirection: 'row', gap: 6 }}>
      <View style={{ flex: 1 }}><TextInput placeholder="Caută piesă, OEM, senzor, grilă..." accessibilityLabel="Caută în stoc" value={query} onChangeText={setQuery}
      autoCorrect={false} autoCapitalize="none" returnKeyType="search" search /></View>
      <Button title="Filtre" icon="filter" onPress={() => setShowFilters(!showFilters)} />
    </View>
    {showFilters && <><VehicleFields make={make} model={model} remember={false} onChange={(brand, next) => setVehicle([brand, next])} />
      <Text>Poziție fizică sau compatibilă</Text>
      <DoorPositionGrid selected={[position]} onToggle={value => setPosition(current => current === value ? '' : value)} />
    </>}
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 5, paddingHorizontal: 4 }}>
      <Text>Total piese: {quantity}</Text>
      <Text>Valoare stoc: <Text style={{ color: '#FF626A', fontWeight: '800' }}>
        {Object.entries(values).map(([currency, value]) => `${value.toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`).join(' · ') || '0,00 RON'}
      </Text></Text>
    </View>
      {!visible.length && <Text style={{ padding: 12 }}>{stockParts.length ? 'Nu am găsit nicio piesă.' : 'Nu există piese active în stoc.'}</Text>}
      {visible.map(part => <InventoryCard key={part.id} part={part} query={query} searchVisible={[
          { label: 'Cod QR', value: part.assemblyParentId ? part.qrCode : qrOf(part) }, { label: 'Locație', value: part.location },
          { label: 'Cod producător', value: part.producerCode }, { label: 'Cod vopsea', value: part.baraFata?.colorCode || part.colorCode },
        ]} quantity={part.quantity ?? 1} onOpen={() => onOpenPart?.(part)}
        side={<Price label="Preț vânzare">{part.price}</Price>}
        footer={<View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 5 }}>
          <Info icon="scan">QR: <Highlight value={part.assemblyParentId ? part.qrCode || '—' : qrOf(part)} query={part.assemblyParentId && !part.qrCode ? '' : query} compact /></Info>
          <Info icon="pin" color={theme.ruby}><Highlight value={part.location || 'Locație nespecificată'} query={part.location ? query : ''} /></Info>
          <Status>În stoc</Status>
        </View>}>
        {part.assemblyParentId && <Info icon="box">{(() => {
          const parent = assemblyStock.find(item => item.id === part.assemblyParentId);
          return parent ? `Ansamblu: ${parent.partName} · QR ${parent.qrCode || '—'}` : 'Componentă de ansamblu';
        })()}</Info>}
        {part.ensemble && <Info icon="box">{ensembleState(assemblyStock, part).incomplete ? 'Ansamblu incomplet' : 'Ansamblu complet'}</Info>}
        {!!part.producerCode && <Info icon="barcode">Producător: <Highlight value={part.producerCode} query={query} compact /></Info>}
        {!!(part.baraFata?.colorCode || part.colorCode) && <Info icon="barcode">Cod vopsea: <Highlight value={part.baraFata?.colorCode || part.colorCode} query={query} compact /></Info>}
      </InventoryCard>)}
  </PageScroll>;
}
