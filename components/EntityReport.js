import React, { useState } from 'react';
import { Image } from 'react-native';
import { Button, Pressable, Text, View } from './Chrome';
import Icon from './Icon';
import SmartInput from './SmartInput';
import { Amount, FinanceCard, Recovery, ron } from './FinanceCards';
import InventoryFilterPanel, { ActiveFilters, amountFilters } from './InventoryFilterPanel';
import { filterOptions, inPriceRange, matchesChoice } from '../domain/inventoryFilters';
import { acquisitionRon, expenseRon, reportFinance, sumKnown } from '../domain/reporting';
import { fold, stockSummary } from '../domain/inventory';
import { theme } from '../config/theme';

const carFilters = [['make', 'Marcă'], ['model', 'Model'], ['year', 'An'], ['engine', 'Motorizare'], ['lotId', 'Lot']];
const lotFilters = [['name', 'Lot']];
const money = result => result.missing ? null : result.amount;

export default function EntityReport({ kind, sales, cars, lots, expenses, stock, onOpenSale }) {
  const [detail, setDetail] = useState(null);
  const [query, setQuery] = useState('');
  const [filterOpen, showFilters] = useState(false);
  const [filters, setFilters] = useState({});
  const carView = kind === 'cars';
  const fields = [...(carView ? carFilters : lotFilters), ...amountFilters, ['sort', 'Ordonare']];
  const rows = carView ? cars.map(car => ({ ...car, make: car.brand })) : lots;
  const title = row => carView ? [row.brand, row.model, row.year].filter(Boolean).join(' ') : row.name || 'Lot fără denumire';
  const options = value => {
    const choices = Object.fromEntries((carView ? carFilters : lotFilters).map(([key]) => [key, filterOptions(
      key === 'model' ? rows.filter(row => matchesChoice(row.make, value.make)) : rows, key)]));
    return { ...choices, priceCurrency: [['RON', 'Lei'], ['EUR', 'EUR']], sort: [['name', 'Denumire'], ['investment', 'Investiție descrescător']] };
  };
  const visible = filters => rows.filter(row => (carView ? carFilters : lotFilters).every(([key]) => matchesChoice(row[key], filters[key])) &&
    inPriceRange(row.acquisitionAmount, row.currency, filters) &&
    fold([title(row), row.engine, row.engineCode, row.vin].filter(Boolean).join(' ')).includes(fold(query)))
    .sort((a, b) => filters.sort === 'investment' ? (acquisitionRon(b) ?? -1) - (acquisitionRon(a) ?? -1) : title(a).localeCompare(title(b)));
  const metrics = row => {
    const relatedCars = carView ? [row] : cars.filter(car => String(car.lotId) === String(row.id));
    const carIds = new Set(relatedCars.map(car => String(car.id)));
    const relevant = record => carIds.has(String(record.donorCarId)) || !carView && String(record.lotId) === String(row.id);
    const ownSales = sales.filter(sale => !sale.returnedAt && relevant(sale));
    const ownExpenses = expenses.filter(relevant);
    const finance = reportFinance({ sales: ownSales, expenses: ownExpenses, donorCars: relatedCars, lots: carView ? [] : [row] });
    const currentParts = stock.filter(part => relevant(part) && Number(part.quantity ?? 1) > 0);
    const current = stockSummary(currentParts);
    const known = money(finance.investment);
    const allocated = carView ? Number(row.allocatedLotCostRon || 0) : 0;
    const cost = known == null ? null : known + allocated;
    const earnings = money(finance.earnings);
    return { ownSales, ownExpenses, currentParts, current, cost, earnings, allocated,
      result: cost == null || earnings == null ? null : carView ? earnings - cost : Math.max(cost - earnings, 0) };
  };
  const render = (row, selected) => {
    const values = metrics(row);
    const cover = row.photos?.[0];
    const summary = <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        {carView && (cover ? <Image source={{ uri: cover }} style={{ width: 58, height: 45, borderRadius: 6 }} /> : <Icon name="car-front" />)}
        <View style={{ flex: 1 }}><Text style={{ fontWeight: '900' }}>{title(row)}</Text>
          <Text>{carView ? [row.engine, row.engineCode].filter(Boolean).join(' · ')
            : `${values.current.quantity} în stoc · ${values.ownSales.reduce((sum, sale) => sum + Number(sale.quantity ?? 1), 0)} vândute`}</Text></View>
        {!selected && <Icon name="chevron" size={16} />}
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}><View style={{ flex: 1 }}><Text>Investiție{carView ? '' : ' totală'}</Text>
        <Amount value={values.cost} cost /></View><View style={{ flex: 1 }}><Text>Încasări</Text><Amount value={values.earnings} /></View></View>
      <View style={{ flexDirection: 'row', gap: 6 }}><View style={{ flex: 1 }}><Text>{carView ? 'Profit' : 'Rămas de recuperat'}</Text>
        <Amount value={values.result} cost={!carView} /></View>
        <View style={{ flex: 1 }}><Text>Valoare stoc rămas</Text><Text>{Object.entries(values.current.values)
          .map(([currency, value]) => `${value.toFixed(2)} ${currency}`).join(' · ') || '—'}</Text></View></View>
      <Recovery cost={values.cost} earnings={values.earnings} />
      {carView && row.lotId && <Text style={{ color: theme.mutedInk }}>{values.allocated ? 'Cost comun alocat · ' + ron(values.allocated) : 'Înainte de costul comun nealocat al lotului.'}</Text>}
    </>;
    return <FinanceCard key={row.id}>{selected ? summary : <Pressable accessibilityRole="button" accessibilityLabel={title(row)} onPress={() => setDetail(row.id)}>{summary}</Pressable>}
      {selected && <>
        <Text>Achiziție · {ron(acquisitionRon(row))}</Text>
        {carView && row.lotId && <Text>Proveniență · {lots.find(lot => String(lot.id) === String(row.lotId))?.name || 'Lot'}</Text>}
        {!carView && <>
          <Text>{['transportAmount', 'customsAmount', 'otherExpensesAmount'].map((key, index) =>
            `${['Transport', 'Taxe', 'Alte costuri'][index]} ${row[key] ?? '—'} ${row.currency || 'RON'}`).join(' · ')}</Text>
          {cars.filter(car => String(car.lotId) === String(row.id)).map(car => <Text key={car.id}>{car.brand} {car.model}</Text>)}
        </>}
        {values.ownExpenses.map(expense => <Text key={expense.id}>{expense.name || expense.type || expense.description} · {ron(expenseRon(expense))}</Text>)}
        {values.ownSales.map(sale => <Button key={sale.id} title={sale.originalPart?.partName || sale.partName || 'Vânzare'}
          onPress={() => onOpenSale(sale)} />)}
        {values.currentParts.map(part => <Text key={part.id}>{part.partName} · {part.price || 'Preț necunoscut'}</Text>)}
      </>}
    </FinanceCard>;
  };
  const selected = rows.find(row => row.id === detail);
  return <View style={{ gap: 8 }}>
    {selected ? <><Button title="Înapoi la listă" onPress={() => setDetail(null)} />{render(selected, true)}</> : <>
      <SmartInput label={carView ? 'Caută mașini' : 'Caută loturi'} search value={query} onChangeText={setQuery} />
      <Button title={`Filtre ${carView ? 'mașini' : 'loturi'}${Object.values(filters).filter(value => Array.isArray(value) ? value.length : !!value).length ? ' · active' : ''}`}
        icon="filter" onPress={() => showFilters(true)} />
      {filterOpen && <InventoryFilterPanel value={filters} fields={fields} optionsFor={options} count={value => visible(value).length}
        onApply={value => { setFilters(value); showFilters(false); }} onClose={() => showFilters(false)} />}
      <ActiveFilters value={filters} fields={fields} options={options(filters)} onChange={setFilters} />
      {visible(filters).map(row => render(row, false))}
      {!visible(filters).length && <Text>Nu există rezultate.</Text>}
    </>}
  </View>;
}
