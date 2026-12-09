import InventoryFilterPanel, { ActiveFilters, sharedFilters, sharedOptions, amountFilters } from './InventoryFilterPanel';
import InventoryCard, { Info, Price, Status } from './InventoryCard';
import Icon from './Icon';
import { Button, Pressable, Text, View } from './Chrome';
import React, { useState } from 'react';

import SmartInput from './SmartInput';
import { filteredSales, filteredSalesTotals, salePart } from '../domain/history';
import { theme } from '../config/theme';

const periods = [['all', 'Toate'], ['today', 'Astăzi'], ['yesterday', 'Ieri'], ['week', '7 zile'],
  ['month', 'Luna aceasta'], ['lastMonth', 'Luna trecută'], ['year', 'Anul acesta'], ['lastYear', 'Anul trecut'], ['range', 'Personalizat']];
const order = [['new', 'Recente'], ['old', 'Vechi'], ['price-up', 'Preț crescător'], ['price-down', 'Preț descrescător']];
const custom = value => value.period === 'range';
const saleFields = [['period','Perioadă'], ['from', 'De la (AAAA-LL-ZZ)', custom], ['to', 'Până la (AAAA-LL-ZZ)', custom],
  ...sharedFilters, ['oem','Cod OEM'], ['qr','Cod QR'], ['customer','Nume client'], ['phone','Telefon', null, 'phone-pad'],
  ...amountFilters, ['sort','Ordonare']];
export const currencyText = (value, currency = 'RON') => `${Number(value || 0).toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;

export function HistoryChoice({ label, checked, onPress }) {
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: checked }}
    style={{ backgroundColor: checked ? theme.ruby : theme.surface, borderRadius: 8, minHeight: 44, padding: 10, justifyContent: 'center' }}>
    <Text style={{ color: checked ? theme.inverse : theme.ink }}>{label}</Text>
  </Pressable>;
}

export default function HistoryList({ sales, stock, onOpen, lots = [], cars = [], historicalSales = sales }) {
  const [showFilters, setShowFilters] = useState(false);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({});
  const items = historicalSales.flatMap(sale => [salePart(sale, stock), ...(sale.assemblyItems || [])]);
  const optionsFor = value => ({ ...sharedOptions(items, cars, lots, value), period: periods, sort: order });
  const validDate = value => !value || /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().startsWith(value);
  const validate = value => !custom(value) || !!(value.from || value.to) && validDate(value.from) && validDate(value.to) &&
    (!value.from || !value.to || value.from <= value.to);
  const visible = filteredSales(filters.period ? historicalSales : sales, { reverse: true, ...filters, query }, stock);
  const summary = filteredSalesTotals(visible);
  return <View style={{ gap: 8 }}>
    <Button title={filters.sort === 'old' ? 'Cele mai vechi → cele mai noi' : 'Cele mai noi → cele mai vechi'} color={theme.anthracite} icon="sort"
      onPress={() => setFilters(current => ({ ...current, sort: current.sort === 'old' ? '' : 'old' }))} />
    <View style={{ flexDirection: 'row', gap: 6 }}>
      <View style={{ flex: 1 }}><SmartInput placeholder="Caută cod, QR sau nume" value={query} onChangeText={setQuery} search /></View>
      <Button title="Filtre" icon="filter" onPress={() => setShowFilters(!showFilters)} />
    </View>
    {showFilters && <InventoryFilterPanel value={filters} fields={saleFields} optionsFor={optionsFor} validate={validate}
      vehicleRecords={items} onClose={() => setShowFilters(false)} onApply={value => {
        setFilters(value.period === 'range' ? value : { ...value, from: '', to: '' });
        setShowFilters(false);
      }} />}
    <ActiveFilters value={filters} fields={saleFields} options={optionsFor(filters)} onChange={value =>
      setFilters(value.period === 'range' ? value : { ...value, from: '', to: '' })} />
    <Text style={{ fontWeight: '800' }}>Ultimele vânzări ({visible.length}) · {Object.entries(summary.totals)
      .map(([currency, value]) => currencyText(value, currency)).join(' · ') || currencyText(0)}</Text>
    <Text>Total piese: {summary.quantity}</Text>
    {visible.map(sale => <InventoryCard key={sale.id} part={salePart(sale, stock)} query={query}
      onOpen={() => onOpen(sale)}
      heading={sale.date && Number.isFinite(Date.parse(sale.date)) ? <Text style={{ color: theme.ink, fontSize: 10 }}>
        {new Date(sale.date).toLocaleDateString('ro-RO')}{'\n'}{new Date(sale.date).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' })}
      </Text> : null}
      footer={<Pressable onPress={() => onOpen(sale)} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 5 }} accessibilityRole="button">
        <Info icon="user">{sale.customerName || 'Client nespecificat'}</Info>
        <Info icon="phone">{sale.customerPhone || 'Telefon nespecificat'}</Info>
        <Icon name="chevron" size={15} color={theme.ink} />
      </Pressable>}>
      <Status>Vândut</Status>
      <Price>{currencyText(sale.total, sale.currency)}</Price>
    </InventoryCard>)}

  </View>;
}
