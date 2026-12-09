import { totalsText } from '../domain/priceTotals';
import { formatPartLocation } from '../domain/partLocation';
import React from 'react';
import { Alert } from 'react-native';
import FrontAssemblyView from './FrontAssemblyView';
import { Button, Text, View } from './Chrome';
import { ensembleChildren, ensembleFinances, ensembleState } from '../domain/ensemble';
import { theme } from '../config/theme';

const money = (value, currency = 'RON') => value === null ? 'Necunoscut' : `${value.toFixed(2)} ${currency}`;

export default function EnsembleDetails({ part, stock, sales, onOpen, onDismantle }) {
  const values = ensembleFinances(stock, sales, part);
  const structure = ensembleState(stock, part);
  const slots = ensembleChildren(stock, part.id, false);
  const currency = part.currency || 'RON';
  return <View style={{ gap: 7 }}>
    {part.subcategory === 'fata_completa' && <FrontAssemblyView items={slots} onSlot={(slot, item) =>
      item ? onOpen(item) : Alert.alert(slot.name, 'Piesa nu este înregistrată în ansamblu.')} />}
    {slots.map(item => <Button key={item.id} title={`${item.partName} · ${Number(item.quantity ?? 1) > 0 ? 'Disponibilă' : 'Vândută'} · ${item.location || formatPartLocation(item) || 'Locație nespecificată'}`}
      onPress={() => onOpen(item)} />)}
    <View style={{ backgroundColor: theme.surface, borderRadius: 12, padding: 10, gap: 4 }}>
      <Text style={{ fontWeight: '800' }}>{structure.incomplete ? 'Ansamblu incomplet' : 'Ansamblu complet'} · {structure.available} componente disponibile</Text>
      {part.reviewAssemblyPrice && <Text style={{ color: theme.danger }}>Verifică prețul ansamblului rămas.</Text>}
      <Text>Cost achiziție: {money(values.cost)}</Text>
      <Text>Încasări: {money(values.receipts)}</Text>
      <Text>Procent recuperat: {values.recovery === null ? 'Necunoscut' : values.recovery.toFixed(1) + '%'}</Text>
      <Text>Rămas de recuperat: {money(values.toRecover)}</Text>
      <Text>Valoare estimată rămasă / suma prețurilor cunoscute: {totalsText(values.totals)}</Text>
      <Text>Prețuri necompletate: {values.missingPrices}</Text>
      <Text>Diferență față de prețul ansamblului: {money(values.difference, currency)}</Text>
      <Text>Marjă estimată: {money(values.margin)}</Text>
      <Text style={{ fontWeight: '800' }}>Istoric ansamblu</Text>
      {(part.assemblyHistory || []).map(entry => <Text key={entry.id}>{entry.date.slice(0, 10)} · {entry.type}{entry.partName ? ` · ${entry.partName}` : ''}</Text>)}
    </View>
    {Number(part.quantity ?? 1) > 0 && <Button title="Dezmembrează ansamblul" color={theme.danger}
      onPress={() => Alert.alert('Dezmembrează ansamblul?', 'Componentele disponibile vor trece în De postat.', [
        { text: 'Renunță', style: 'cancel' }, { text: 'Dezmembrează', onPress: onDismantle },
      ])} />}
  </View>;
}
