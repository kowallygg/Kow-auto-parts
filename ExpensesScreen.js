import { useRouteBack, confirmDiscard } from './components/AppHeader';
import InventoryFilterPanel, { ActiveFilters, amountFilters } from './components/InventoryFilterPanel';
import { filterOptions, inPriceRange, matchesChoice } from './domain/inventoryFilters';
import React, { useRef, useState } from 'react';
import { Alert } from 'react-native';
import PageScroll from './components/PageScroll';
import { Button, Text } from './components/Chrome';
import SmartInput from './components/SmartInput';
import PhotoManager, { PhotoGallery } from './components/PhotoManager';
import { Amount, FinanceCard, ron } from './components/FinanceCards';
import { generalExpense, dateKey, expenseNames, expenseRon, onPeriod, sumKnown } from './domain/reporting';
import { fold, identity } from './domain/inventory';
import { remember } from './storage/catalog';
import { theme } from './config/theme';

export default function ExpensesScreen({ expenses, onSave, onDelete }) {
  const [form, setForm] = useState(null);
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState({});
  const [filterOpen, showFilters] = useState(false);
  const [period, setPeriod] = useState('month');
  const lock = useRef(false);
  useRouteBack(() => {
    if (!form) return false;
    if (!lock.current) confirmDiscard(true, () => setForm(null));
    return true;
  });
  const patch = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const all = expenses.filter(generalExpense);
  const fields = [['name', 'Denumire'], ['supplier', 'Furnizor'], ...amountFilters, ['sort', 'Ordonare']];
  const options = () => ({ name: filterOptions(all, 'name'), supplier: filterOptions(all, 'supplier'),
    priceCurrency: filterOptions(all, 'currency'), sort: [['new', 'Recente'], ['old', 'Vechi'], ['price', 'Sumă descrescător']] });
  const result = filters => all.filter(row => onPeriod(row.date, period) && matchesChoice(row.name, filters.name) &&
    matchesChoice(row.supplier, filters.supplier) && inPriceRange(row.amount, row.currency, filters) &&
    fold([row.name, row.supplier, row.description].filter(Boolean).join(' ')).includes(fold(query)))
    .sort((a, b) => filters.sort === 'price' ? (expenseRon(b) ?? -1) - (expenseRon(a) ?? -1)
      : String(b.date).localeCompare(String(a.date)) * (filters.sort === 'old' ? -1 : 1));
  const visible = result(filters);
  const total = sumKnown(visible.map(expenseRon));
  const save = async () => {
    if (lock.current) return;
    const amount = Number(String(form.amount ?? '').replace(',', '.'));
    const quantity = Number(form.quantity);
    const exchangeRate = form.currency === 'EUR' ? Number(String(form.exchangeRate ?? '').replace(',', '.')) : 1;
    if (!form.name?.trim() || !String(form.amount ?? '').trim() || !(amount >= 0) || !Number.isFinite(amount) ||
        !(quantity > 0) || !Number.isFinite(quantity) || !Number.isFinite(exchangeRate) || !(exchangeRate > 0) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(form.date) || dateKey(form.date) !== form.date) {
      Alert.alert('Date incomplete', 'Verifică denumirea, suma, cantitatea, data și cursul.');
      return;
    }
    lock.current = true;
    try {
      await onSave({ ...form, name: form.name.trim(), amount, quantity, exchangeRate, amountRon: amount * exchangeRate });
      setForm(null);
      await remember('expense-name', form.name);
    } catch (error) { Alert.alert('Salvare eșuată', error.message); }
    finally { lock.current = false; }
  };
  return <PageScroll contentContainerStyle={{ padding: 10, gap: 8 }} keyboardShouldPersistTaps="handled">
    {form ? <FinanceCard>
      <SmartInput label="Denumire cheltuială" catalog="expense-name" entries={expenseNames}
        value={form.name || ''} onChangeText={value => patch('name', value)} />
      <Button title="Memorează denumirea" icon="add" disabled={!form.name?.trim()} onPress={() =>
        remember('expense-name', form.name).catch(error => Alert.alert('Eroare', error.message))} />
      {[
        ['supplier', 'Furnizor'], ['amount', 'Sumă'], ['quantity', 'Cantitate'], ['date', 'Dată (AAAA-LL-ZZ)'], ['description', 'Observații'],
        ...(form.currency === 'EUR' ? [['exchangeRate', 'Curs EUR → Lei']] : []),
      ].map(([key, label]) => <SmartInput key={key} label={label} value={String(form[key] ?? '')}
        keyboardType={['amount', 'quantity', 'exchangeRate'].includes(key) ? 'decimal-pad' : 'default'} onChangeText={value => patch(key, value)} />)}
      {[['RON', 'Lei'], ['EUR', '€']].map(([key, label]) => <Button key={key} title={label}
        color={form.currency === key ? theme.success : undefined} onPress={() => patch('currency', key)} />)}
      <PhotoManager photos={form.photos} onChange={value => patch('photos', value)} />
      <Button title="Salvează cheltuiala" color={theme.success} onPress={save} />
      <Button title="Anulează" onPress={() => setForm(null)} />
    </FinanceCard> : <>
      <Button title={period === 'month' ? 'Luna aceasta' : 'Toată perioada'} onPress={() => setPeriod(period === 'month' ? 'all' : 'month')} />
      <SmartInput search label="Caută cheltuieli" value={query} onChangeText={setQuery} />
      <Button title={`Filtre${Object.values(filters).filter(value => Array.isArray(value) ? value.length : !!value).length ? ' · active' : ''}`}
        icon="filter" onPress={() => showFilters(true)} />
      {filterOpen && <InventoryFilterPanel value={filters} fields={fields} optionsFor={options} count={value => result(value).length}
        onClose={() => showFilters(false)} onApply={value => { setFilters(value); showFilters(false); }} />}
      <ActiveFilters value={filters} fields={fields} options={options(filters)} onChange={setFilters} />
      <FinanceCard><Amount value={total.amount} cost /><Text>{visible.length} cheltuieli{total.missing ? ` · ${total.missing} fără curs/sumă` : ''}</Text></FinanceCard>
      <Button title="Adaugă cheltuială" color={theme.success} onPress={() => setForm({ id: identity(), date: dateKey(new Date()), currency: 'RON', quantity: '1', photos: [] })} />
      {visible.map((row, i) => <React.Fragment key={row.id}>
        {row.date !== visible[i - 1]?.date && <Text>{row.date || 'Dată nespecificată'}</Text>}
        <FinanceCard><Text style={{ fontWeight: '800' }}>{row.name || row.type || 'Cheltuială'}</Text>
          <Text>{[row.quantity, row.supplier, row.description].filter(Boolean).join(' · ')}</Text>
          <Text style={{ color: theme.danger }}>{ron(expenseRon(row))}</Text>
          {!!row.photos?.length && <PhotoGallery photos={row.photos} />}
          <Button title="Editează" onPress={() => setForm({ ...row })} />
          <Button title="Șterge" color={theme.danger} onPress={() => Alert.alert('Șterge cheltuiala?', row.name, [
            { text: 'Renunță', style: 'cancel' }, { text: 'Șterge', style: 'destructive', onPress: () => onDelete(row.id) },
          ])} />
        </FinanceCard>
      </React.Fragment>)}
    </>}
  </PageScroll>;
}
