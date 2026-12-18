import React from 'react';
import { Alert } from 'react-native';
import FrontAssemblyView from './FrontAssemblyView';
import Icon from './Icon';
import { Button, Pressable, Text, View } from './Chrome';
import { FormCard } from './SpecialFormFields';
import { assemblySlotsFor, ensembleChildren, ensembleFinances, ensembleState } from '../domain/ensemble';
import { compactPartLocation } from '../domain/partLocation';
import { readPrice, totalsText } from '../domain/priceTotals';
import { theme } from '../config/theme';

const money = (value, currency = 'RON') => value == null ? 'Necunoscut' : `${value.toFixed(2)} ${currency}`;
const row = { flexDirection: 'row', gap: 6 };
const cell = { flex: 1 };
const amountColor = value => value == null ? theme.ink : value < 0 ? theme.danger : theme.success;

function Metric({ label, value, color }) {
  return <View style={{ ...cell, backgroundColor: theme.mutedSurface, borderRadius: 9, padding: 8 }}>
    <Text>{label}</Text>
    <Text style={{ fontWeight: '800', color }}>{value}</Text>
  </View>;
}

export default function EnsembleDetails({ part, stock, sales, onOpen, onDismantle, onEdit, onShare, onSell }) {
  const [historyOpen, setHistoryOpen] = React.useState(false);
  const values = ensembleFinances(stock, sales, part);
  const structure = ensembleState(stock, part);
  const slots = ensembleChildren(stock, part.id, false);
  const packagePrice = readPrice(part.price, part.currency);
  const history = part.assemblyHistory || [];
  const active = Number(part.quantity ?? 1) > 0;
  return <View style={{ gap: 7 }}>
    {part.subcategory === 'fata_completa' && <FrontAssemblyView items={slots} onSlot={(slot, item) =>
      item ? onOpen(item) : Alert.alert(slot.name, 'Piesa nu este înregistrată în ansamblu.')} />}
    <FormCard title={`Componente · ${structure.available} disponibile`}>
      <Text style={{ fontWeight: '800', color: structure.incomplete ? theme.danger : theme.success }}>
        {structure.empty && part.hayonType ? 'Ansamblu gol' : structure.incomplete ? 'Ansamblu incomplet' : 'Ansamblu complet'}
      </Text>
      {part.hayonType && assemblySlotsFor(part.subcategory, part.hayonType)
        .filter(slot => !slots.some(item => item.assemblySlot === slot.id))
        .map(slot => <View key={slot.id} style={{ ...row, padding: 7 }}>
          <Text style={{ ...cell, color: theme.mutedInk }}>{slot.name}</Text>
          <Text style={{ color: theme.mutedInk }}>Lipsește</Text>
        </View>)}
      {slots.map(item => {
        const available = Number(item.quantity ?? 1) > 0;
        const price = readPrice(item.price, item.currency);
        return <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={item.partName} onPress={() => onOpen(item)}
          style={{ padding: 7, minHeight: 44, backgroundColor: theme.mutedSurface, borderRadius: 9, marginTop: 4 }}>
          <View style={row}>
            <Text style={{ ...cell, fontWeight: '800' }}>{item.partName}</Text>
            <Text style={{ color: theme.danger }}>{price ? money(price.amount, price.currency) : 'Preț necunoscut'}</Text>
          </View>
          <View style={row}>
            <Text style={{ ...cell, color: theme.mutedInk }}>{compactPartLocation(item)}</Text>
            <Text style={{ color: available ? theme.success : theme.danger }}>{available ? 'Disponibilă' : 'Vândută'}</Text>
          </View>
        </Pressable>;
      })}
    </FormCard>
    <FormCard title="Rentabilitate">
      {part.reviewAssemblyPrice && <Text style={{ color: theme.danger }}>Verifică prețul ansamblului rămas.</Text>}
      <View style={row}>
        <Metric label="Cost achiziție" value={money(values.cost)} color={theme.danger} />
        <Metric label="Încasări" value={totalsText(values.receiptTotals)} color={theme.success} />
      </View>
      <View style={row}>
        <Metric label="Valoare stoc rămas" value={Object.keys(values.totals).length ? totalsText(values.totals) : structure.available ? 'Necunoscut' : money(0)} />
        <Metric label="Marjă estimată" value={money(values.margin)} color={amountColor(values.margin)} />
      </View>
      <Text>Procent recuperat: {values.recovery === null ? 'Necunoscut' : values.recovery.toFixed(1) + '%'}</Text>
      <View accessibilityElementsHidden style={{ height: 7, backgroundColor: theme.mutedSurface, borderRadius: 4 }}>
        <View style={{ height: '100%', width: `${Math.min(100, Math.max(0, values.recovery ?? 0))}%`, backgroundColor: theme.success, borderRadius: 4 }} />
      </View>
      <Text>Rămas de recuperat: {money(values.toRecover)}</Text>
      <Text>Prețuri necompletate: {values.missingPrices}</Text>
      <Text>Preț ansamblu: {packagePrice ? money(packagePrice.amount, packagePrice.currency) : 'Necunoscut'}</Text>
      <Text>Diferență pachet − total: {money(values.difference, packagePrice?.currency)}</Text>
    </FormCard>
    <FormCard>
      <Pressable accessibilityRole="button" accessibilityLabel={`Istoric ansamblu · ${history.length} evenimente`}
        accessibilityState={{ expanded: historyOpen }} onPress={() => setHistoryOpen(!historyOpen)}
        style={{ ...row, alignItems: 'center', minHeight: 44 }}>
        <Text style={{ ...cell, fontWeight: '800' }}>Istoric ansamblu · {history.length} evenimente</Text>
        <Icon name={historyOpen ? 'check' : 'chevron'} size={16} />
      </Pressable>
      {historyOpen && history.map(entry => <Text key={entry.id}>
        {[entry.date?.slice(0, 10), entry.type, entry.partName, entry.description].filter(Boolean).join(' · ')}
      </Text>)}
    </FormCard>
    <View style={row}>
      <View style={cell}><Button title="Editează" icon="edit" onPress={onEdit} /></View>
      <View style={cell}><Button title="Trimite pe WhatsApp" icon="phone" color={theme.success} onPress={onShare} /></View>
    </View>
    <View style={row}>
      <View style={cell}><Button title="Dezmembrează" icon="layers" color={theme.danger} disabled={!active}
        onPress={() => Alert.alert('Dezmembrează ansamblul?', 'Componentele disponibile vor trece în De postat.', [
          { text: 'Renunță', style: 'cancel' }, { text: 'Dezmembrează', onPress: onDismantle },
        ])} /></View>
      <View style={cell}><Button title={active ? 'Vinde piesa' : 'Stoc epuizat'} icon="sale" color={theme.ruby}
        disabled={!active} onPress={onSell} /></View>
    </View>
  </View>;
}
