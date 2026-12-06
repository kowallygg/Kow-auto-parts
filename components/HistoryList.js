import InventoryCard, { Info, Price, Status } from './InventoryCard';
import Icon from './Icon';
import { Button, Pressable, Text, View } from './Chrome';
import React, { useState } from 'react';

import SmartInput from './SmartInput';
import { filteredSales, revenueRon, salePart } from '../domain/history';
import { theme } from '../config/theme';

const periods = [['all', 'Toate'], ['today', 'Azi'], ['week', '7 zile'], ['month', 'Luna curentă'], ['range', 'Interval']];
export const currencyText = (value, currency = 'RON') => `${Number(value || 0).toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;

export function HistoryChoice({ label, checked, onPress }) {
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: checked }}
    style={{ backgroundColor: checked ? theme.ruby : theme.surface, borderRadius: 8, minHeight: 44, padding: 10, justifyContent: 'center' }}>
    <Text style={{ color: checked ? theme.inverse : theme.ink }}>{label}</Text>
  </Pressable>;
}

export default function HistoryList({ sales, stock, onOpen }) {
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ period: 'all', query: '', from: '', to: '', reverse: true, category: '', subcategory: '' });
  const update = (key, value) => setFilters(current => ({ ...current, [key]: value, ...(key === 'category' ? { subcategory: '' } : {}) }));
  const items = sales.map(sale => salePart(sale, stock));
  const options = (key, label, entries) => [...new Map(entries.filter(item => item[key]).map(item => [item[key], item[label] || item[key]]))];
  const categories = options('category', 'categoryName', items);
  const subs = options('subcategory', 'subcategoryName', items.filter(item => !filters.category || item.category === filters.category));
  const validDate = value => {
    if (!value) return true;
    const time = Date.parse(value);
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(time) && new Date(time).toISOString().startsWith(value);
  };
  const usable = filters.period !== 'range' || (!!(filters.from || filters.to) &&
    validDate(filters.from) && validDate(filters.to) && (!filters.from || !filters.to || filters.from <= filters.to));
  const visible = usable ? filteredSales(sales, filters, stock) : [];
  const row = { flexDirection: 'row', flexWrap: 'wrap', gap: 5 };
  return <View style={{ gap: 8 }}>
    <Button title={filters.reverse ? 'Cele mai noi → cele mai vechi' : 'Cele mai vechi → cele mai noi'} color={theme.anthracite} icon="sort"
      onPress={() => update('reverse', !filters.reverse)} />
    <View style={{ flexDirection: 'row', gap: 6 }}>
      <View style={{ flex: 1 }}><SmartInput placeholder="Caută cod, QR sau nume" value={filters.query} onChangeText={value => update('query', value)} search /></View>
      <Button title="Filtre" icon="filter" onPress={() => setShowFilters(!showFilters)} />
    </View>
    {showFilters && <>
    <View style={row}>{periods.map(([key, label]) => <HistoryChoice key={key} label={label} checked={filters.period === key} onPress={() => update('period', key)} />)}</View>
    {filters.period === 'range' && <>
      <SmartInput label="De la (AAAA-LL-ZZ)" value={filters.from} onChangeText={value => update('from', value)} />
      <SmartInput label="Până la (AAAA-LL-ZZ)" value={filters.to} onChangeText={value => update('to', value)} />
      {!usable && <Text style={{ color: theme.warning }}>Introdu un interval calendaristic valid.</Text>}
    </>}
    {!!categories.length && <View style={row}>
      {[['', 'Toate categoriile'], ...categories].map(([key, label]) => <HistoryChoice key={key} label={label} checked={filters.category === key} onPress={() => update('category', key)} />)}
    </View>}
    {!!subs.length && <View style={row}>
      {[['', 'Toate subcategoriile'], ...subs].map(([key, label]) => <HistoryChoice key={key} label={label} checked={filters.subcategory === key} onPress={() => update('subcategory', key)} />)}
    </View>}
    </>}
    <Text style={{ fontWeight: '800' }}>Ultimele vânzări ({visible.length}) · {currencyText(visible.reduce((sum, item) => sum + revenueRon(item), 0))}</Text>
    {visible.map(sale => <InventoryCard key={sale.id} part={salePart(sale, stock)} query={filters.query}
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
