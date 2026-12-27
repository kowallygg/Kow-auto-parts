import { vehicleCompatibilityPairs } from './domain/vehicleCompatibility';
import InventoryFilterPanel, { ActiveFilters, sharedFilters, sharedOptions, amountFilters } from './components/InventoryFilterPanel';
import { filterOptions, matchesStockFilters } from './domain/inventoryFilters';
import { assemblyStatusLabels } from './domain/assembly';
import { ensembleChildren, ensembleState } from './domain/ensemble';
import { assemblyLocation, shelfFields, shelfLocation } from './domain/partLocation';
import { compatibleYearsOf } from './domain/years';
import { Highlight } from './components/PartSearchHighlight';
import PageScroll from './components/PageScroll';
import React, { useState } from 'react';
import { Button, Text, TextInput, View } from './components/Chrome';
import InventoryCard, { Info, Price, Status } from './components/InventoryCard';
import { theme } from './config/theme';
import { availableComponents, qrOf, stockSummary } from './domain/inventory';
import { matchesPart } from './partSearch';

const stockFields = [
  ['year', 'An'], ['engine', 'Motorizare'], ['engineCode', 'Cod motor'], ['colorCode', 'Cod culoare'],
  ...sharedFilters, ['position', 'Poziție'], ['facelift', 'Facelift / Non-Facelift'], ['status', 'Stare ansamblu'],
  ['locationType', 'Locație'], ...shelfFields.map(([key, label]) =>
    [key, label, values => !values.locationType || [].concat(values.locationType).some(shelfLocation)]),
  ...amountFilters,
];

export default function StockScreen({ stockParts = [], onOpenPart, scopeLabel, assemblyStock = stockParts,
  showAccessoryRows = true, catalog, scopeCategory, scopeSubcategory, lots = [], cars = [] }) {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({});
  const [showFilters, setShowFilters] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(!!scopeCategory && !scopeSubcategory);
  const fields = stockFields.filter(([key]) => !(scopeCategory && key === 'category' || scopeSubcategory && key === 'subcategory'));
  const locationFor = part => part.ensemble ? assemblyLocation(part, ensembleChildren(assemblyStock, part.id)) : part.location;
  const filterParts = stockParts.map(part => {
    if (!part.ensemble) return part;
    const children = ensembleChildren(assemblyStock, part.id);
    const location = locationFor(part);
    const common = location && location !== 'Locații multiple' ? children[0] : null;
    const stored = common || (children.length ? {} : part);
    const state = ensembleState(assemblyStock, part);
    return { ...part, locationType: stored.locationType || location,
      shelf: stored.shelf, column: stored.column, level: stored.level,
      stockStatus: state.empty && part.hayonType ? 'Goală' : state.incomplete ? 'Incompletă' : 'Completă' };
  });
  const optionsFor = values => {
    const keyOptions = Object.fromEntries(['engine','engineCode','shelf','column','level'].map(key => [key, filterOptions(key === 'engineCode' ? filterParts.flatMap(part => [part, ...(part.compatibleEngineCodes || []).map(engineCode => ({ engineCode }))]) : filterParts,key)]));
    const pick = (items, key) => filterOptions(items.filter(Boolean).flat().map(value => ({ [key]: value })), key);
    return {
      ...sharedOptions(filterParts, cars, lots, values), ...keyOptions,
      year: pick(filterParts.flatMap(part => [part.year, part.baraFata?.year, part.compatibleYears, part.bodywork?.years, compatibleYearsOf(part.baraFata || {}), ...vehicleCompatibilityPairs(part).map(pair => pair.years)]), 'year'),
      colorCode: pick(filterParts.map(part => part.baraFata?.colorCode || part.colorCode), 'colorCode'),
      position: pick(filterParts.flatMap(part => [part, ...availableComponents(part)]).flatMap(item => [item.position, item.positionCompatibility]), 'position'),
      facelift: pick(filterParts.flatMap(part => Object.entries(part.bodywork?.flags || {}).filter(([key, value]) => value && /^(non-)?facelift$/i.test(key)).map(([key]) => key)), 'facelift'),
      status: pick(filterParts.flatMap(part => part.stockStatus ? [part.stockStatus] : assemblyStatusLabels(part)), 'status'),
      locationType: pick(filterParts.map(part => part.locationType || part.location), 'locationType'),
    };
  };
  const results = filters => stockParts.filter((part, index) => (showAccessoryRows || !part.componentSource || !!query.trim() || Object.values(filters).some(value => Array.isArray(value) ? value.length : !!value)) &&
    matchesPart({ ...part, location: locationFor(part) }, query) && matchesStockFilters(filterParts[index], filters));
  const visible = results(filters);
  const { values, quantity } = stockSummary(visible);
  return <PageScroll contentContainerStyle={{ backgroundColor: theme.background, paddingHorizontal: 8, gap: 8, paddingBottom: 9 }}>
    {!!scopeLabel && <Text style={{ fontWeight: '800' }}>{scopeLabel}</Text>}
    <View style={{ flexDirection: 'row', gap: 6 }}>
      <View style={{ flex: 1 }}><TextInput placeholder={scopeLabel ? `Caută în ${scopeLabel}…` : "Caută piesă, OEM, senzor, grilă..."} accessibilityLabel="Caută în stoc" value={query} onChangeText={setQuery}
      autoCorrect={false} autoCapitalize="none" returnKeyType="search" search /></View>
      <Button title="Filtre" icon="filter" onPress={() => setShowFilters(!showFilters)} />
    </View>
    {showFilters && <InventoryFilterPanel value={filters} fields={fields} optionsFor={optionsFor} vehicleRecords={stockParts} count={value => results(value).length}
      onClose={() => setShowFilters(false)} onApply={value => { setFilters(value); setShowFilters(false); }} />}
    <ActiveFilters value={filters} fields={fields} options={optionsFor(filters)} onChange={setFilters} />
    {catalog && <Button title={catalogOpen ? 'Ascunde categoriile' : 'Categorii în stoc'} onPress={() => setCatalogOpen(!catalogOpen)} />}
    {!query.trim() && catalogOpen && catalog}
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 5, paddingHorizontal: 4 }}>
      <Text>Total piese: {quantity}</Text><Text>Rezultate: {visible.length}</Text>
      <Text>Valoare stoc: <Text style={{ color: '#FF626A', fontWeight: '800' }}>
        {Object.entries(values).map(([currency, value]) => `${value.toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`).join(' · ') || '0,00 RON'}
      </Text></Text>
    </View>
      {!visible.length && <Text style={{ padding: 12 }}>{stockParts.length ? 'Nu am găsit nicio piesă.' : 'Nu există piese active în stoc.'}</Text>}
      {visible.map(part => <InventoryCard key={part.id} part={part} query={query} searchVisible={[
          { label: 'Cod QR', value: part.assemblyParentId ? part.qrCode : qrOf(part) }, { label: 'Locație', value: locationFor(part) },
          { label: 'Cod producător', value: part.producerCode }, { label: 'Cod vopsea', value: part.baraFata?.colorCode || part.colorCode },
        ]} quantity={part.quantity ?? 1} onOpen={() => onOpenPart?.(part)}
        side={<Price label="Preț vânzare">{part.price}</Price>}
        footer={<View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 5 }}>
          <Info icon="scan">QR: <Highlight value={part.assemblyParentId ? part.qrCode || '—' : qrOf(part)} query={part.assemblyParentId && !part.qrCode ? '' : query} compact /></Info>
          <Info icon="pin" color={theme.ruby}><Highlight value={locationFor(part) || 'Locație nespecificată'} query={locationFor(part) ? query : ''} /></Info>
          <Status>În stoc</Status>
        </View>}>
        {part.assemblyParentId && <Info icon="box">{(() => {
          const parent = assemblyStock.find(item => item.id === part.assemblyParentId);
          return parent ? `Ansamblu: ${parent.partName} · QR ${parent.qrCode || '—'}` : 'Componentă de ansamblu';
        })()}</Info>}
        {part.ensemble && <Info icon="box">{filterParts[stockParts.indexOf(part)].stockStatus === 'Goală' ? 'Ansamblu gol' : ensembleState(assemblyStock, part).incomplete ? 'Ansamblu incomplet' : 'Ansamblu complet'}</Info>}
        {!!part.producerCode && <Info icon="barcode">Producător: <Highlight value={part.producerCode} query={query} compact /></Info>}
        {!!(part.baraFata?.colorCode || part.colorCode) && <Info icon="barcode">Cod vopsea: <Highlight value={part.baraFata?.colorCode || part.colorCode} query={query} compact /></Info>}
      </InventoryCard>)}
  </PageScroll>;
}
