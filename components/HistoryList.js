import React, { useState } from 'react';
import { Button, Pressable, Text, View } from 'react-native';
import SmartInput from './SmartInput';
import { filteredSales, revenueRon, salePart } from '../domain/history';
import { theme } from '../config/theme';

const periods = [['all', 'Toate'], ['today', 'Azi'], ['week', '7 zile'], ['month', 'Luna curentă'], ['range', 'Interval']];
export const currencyText = (value, currency = 'RON') => `${Number(value || 0).toFixed(2)} ${currency}`;

export function HistoryChoice({ label, checked, onPress }) {
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: checked }}
    style={{ backgroundColor: checked ? theme.anthracite : theme.surface, borderRadius: 8, minHeight: 44, padding: 10, justifyContent: 'center' }}>
    <Text style={{ color: checked ? theme.inverse : theme.text }}>{label}</Text>
  </Pressable>;
}

export default function HistoryList({ sales, stock, onOpen }) {
  const [filters, setFilters] = useState({ period: 'all', query: '', from: '', to: '', reverse: false, category: '', subcategory: '' });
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
    <SmartInput label="Caută cod, QR sau nume" value={filters.query} onChangeText={value => update('query', value)} />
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
    <Button title={filters.reverse ? 'Nou → vechi' : 'Vechi → nou'} color={theme.anthracite} onPress={() => update('reverse', !filters.reverse)} />
    <Text style={{ fontWeight: '700' }}>{visible.length} vânzări · {currencyText(visible.reduce((sum, item) => sum + revenueRon(item), 0))}</Text>
    {visible.map(sale => <Pressable accessibilityRole="button" key={sale.id} onPress={() => onOpen(sale)}
      style={{ backgroundColor: theme.surface, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: theme.border }}>
      <Text style={{ fontWeight: '700' }}>{salePart(sale, stock).partName}</Text>
      <Text>{[sale.date ? new Date(sale.date).toLocaleDateString('ro-RO') : '', sale.qrCode, sale.customerName].filter(Boolean).join(' · ')}</Text>
      <Text style={{ color: sale.returnedAt ? theme.danger : theme.ruby }}>{sale.returnedAt ? 'Returnată / anulată' : currencyText(sale.total, sale.currency)}</Text>
    </Pressable>)}
  </View>;
}
