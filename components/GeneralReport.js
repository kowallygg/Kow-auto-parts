import React, { useState } from 'react';
import { Button, Text, View } from './Chrome';
import { Amount, FinanceCard, FinanceChart, ron } from './FinanceCards';
import { dateKey, onPeriod, reportFinance } from '../domain/reporting';
import { stockSummary } from '../domain/inventory';

export default function GeneralReport({ sales, donorCars, lots, expenses, stock }) {
  const [period, setPeriod] = useState('all');
  const filter = rows => rows.filter(row => onPeriod(row.date || row.acquisitionDate || row.purchaseDate || row.createdAt, period));
  const groups = { sales: filter(sales), donorCars: filter(donorCars), lots: filter(lots), expenses: filter(expenses) };
  const totals = reportFinance(groups);
  const days = [...new Set(Object.values(groups).flat().map(row => dateKey(row.date || row.acquisitionDate || row.purchaseDate || row.createdAt)).filter(Boolean))].sort();
  const chart = days.map(day => {
    const values = reportFinance(Object.fromEntries(Object.entries(groups).map(([key, rows]) =>
      [key, rows.filter(row => dateKey(row.date || row.acquisitionDate || row.purchaseDate || row.createdAt) === day)])));
    return { day, income: values.earnings.amount, cost: values.investment.amount + values.overhead.amount };
  });
  const active = stock.filter(row => Number(row.quantity ?? 1) > 0 && !row.assemblyParentId);
  const current = stockSummary(active);
  const unpriced = active.filter(row => !String(row.price || '').trim()).length;
  return <>
    <Button title={period === 'all' ? 'Toată perioada' : 'Luna aceasta'} onPress={() => setPeriod(period === 'all' ? 'month' : 'all')} />
    <FinanceCard>
      <Text style={{ fontWeight: '900' }}>Rezultat financiar</Text>
      <Amount value={totals.missing ? null : totals.result} />
      <Text>Încasări · {ron(totals.earnings.amount)}</Text>
      <Text>Investiții · {ron(totals.investment.amount)}</Text>
      <Text>Cheltuieli generale · {ron(totals.overhead.amount)}</Text>
      {!!totals.missing && <Text>{totals.missing} înregistrări cu sume sau cursuri indisponibile. Sunt afișate sumele cunoscute.</Text>}
    </FinanceCard>
    <FinanceCard>
      <Text>Situația curentă</Text>
      {!!unpriced && <Text>{unpriced} poziții fără preț înregistrat</Text>}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Text>Valoare stoc</Text><Text>{Object.entries(current.values).map(([currency, value]) => `${value.toFixed(2)} ${currency}`).join(' · ') || '—'}</Text></View>
        <View style={{ flex: 1 }}><Text>Piese în stoc</Text><Text>{current.quantity}</Text></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Text>Mașini donatoare</Text><Text>{donorCars.length}</Text></View>
        <View style={{ flex: 1 }}><Text>Loturi</Text><Text>{lots.length}</Text></View>
      </View>
    </FinanceCard>
    <FinanceChart rows={chart} />
  </>;
}
