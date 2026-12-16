import { engineSaleOptions } from '../domain/engineSales';
import { flattenComponents } from '../domain/componentTree';
import { isAssembly } from '../domain/assembly';
import PageScroll from './PageScroll';
import CustomerFields from './CustomerFields';
import AppHeader, { confirmDiscard } from './AppHeader';
import { Button, Pressable, Text, View } from './Chrome';
import React, { useRef, useState } from 'react';
import { Alert, Modal, StyleSheet } from 'react-native';
import { componentLabel, identity, unitsOf } from '../domain/inventory';
import { theme } from '../config/theme';
import SmartInput from './SmartInput';
import QuantityStep from './QuantityStep';

const modes = [['complete', 'Complet'], ['bare', 'Gol'], ['partial', 'Accesorii selectate']];
const complete = { mode: 'complete', components: [] };

function Choice({ label, checked, onPress, radio = false }) {
  return <Pressable style={[styles.choice, checked && styles.checked]} accessibilityRole={radio ? 'radio' : 'checkbox'}
    accessibilityState={{ checked }} onPress={onPress}><Text>{label}</Text></Pressable>;
}

export default function SaleModal({ part, onClose, onSell, customerSales, assemblyParts = [] }) {
  const units = unitsOf(part);
  const initialPrice = String(part.price || '0').match(/\d+(?:[.,]\d+)?/)?.[0] || '0';
  const currency = part.currency || String(part.price || '').match(/\b(RON|EUR|GBP)\b/)?.[0] || 'RON';
  const needsExact = units.length > 1 && new Set(units.map(unit => JSON.stringify(unit.components))).size > 1;
  const saleModes = isAssembly(part) ? [...modes, ['accessory', 'Doar un accesoriu']] : modes;
  const engineSale = engineSaleOptions(part, assemblyParts);
  const [selectedParts, setSelectedParts] = useState([]);
  const [dismantleRemaining, setDismantleRemaining] = useState(false);
  const [manualUnits, setManualUnits] = useState(false);
  const distinct = needsExact || manualUnits;
  const [quantity, setQuantity] = useState('1');
  const [unitIndex, setUnitIndex] = useState('1');
  const [selection, setSelection] = useState({});
  const [config, setConfig] = useState({});
  const [price, setPrice] = useState(initialPrice);
  const [exchangeRate, setExchangeRate] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const operation = useRef(identity());
  const saving = useRef(false);
  const unitPrice = Number(price.replace(',', '.'));
  const count = Number(quantity);
  const unit = units[Number(unitIndex) - 1];
  const chosen = distinct ? units.filter(item => selection[item.id]) : units.slice(0, count);
  const configKey = distinct ? unit?.id : 'all';
  const pick = config[configKey] || complete;
  const setPick = next => setConfig(current => ({ ...current, [configKey]: next }));
  const total = unitPrice * count;
  const rate = currency === 'RON' ? 1 : Number(exchangeRate.replace(',', '.'));

  const confirm = async () => {
    if (saving.current) return;
    const picks = chosen.map(item => ({ id: item.id, ...(config[distinct ? item.id : 'all'] || complete) }));
    if (!Number.isInteger(count) || count < 1 || count > units.length || picks.length !== count ||
        !price.trim() || !Number.isFinite(unitPrice) || unitPrice < 0 ||
        !Number.isFinite(rate) || rate <= 0 || !customerName.trim() || !customerPhone.trim() ||
        picks.some(item => item.mode === 'partial' && !item.components.length) ||
        (picks.some(item => item.mode === 'accessory') && (picks.length !== 1 || picks[0].components.length !== 1))) {
      Alert.alert('Date incomplete', 'Verifică unitățile, accesoriile, prețul și datele clientului.');
      return;
    }
    saving.current = true;
    setBusy(true);
    try {
      await onSell({ id: operation.current, partId: part.id, partName: part.partName, units: picks, quantity: count,
        ...(part.ensemble && selectedParts.length ? { assemblyIds: selectedParts,
          dismantleRemaining: dismantleRemaining && (!engineSale || selectedParts.some(id => engineSale.coreIds.includes(id))) } : {}),
        unitPrice, exchangeRate: rate, customerName: customerName.trim(), customerPhone: customerPhone.trim() });
      onClose();
    } catch (error) {
      Alert.alert('Vânzarea nu a fost salvată', error.message);
    } finally { saving.current = false; setBusy(false); }
  };

  const dismiss = () => {
    if (saving.current) return;
    confirmDiscard(!!(customerName || customerPhone || price !== initialPrice || quantity !== '1' || selectedParts.length || Object.keys(config).length || chosen.length && distinct), onClose);
  };
  return <Modal onRequestClose={dismiss} animationType="slide">
    <AppHeader title="Înregistrează vânzarea" onBack={dismiss} />
    <PageScroll header={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      {part.ensemble && !!assemblyParts.length && <View style={styles.card}>
        {(!engineSale || engineSale.complete) && <Choice radio label="Ansamblu integral" checked={!selectedParts.length} onPress={() => setSelectedParts([])} />}
        {engineSale?.complete && part.subcategory === 'motor_complet' && <Choice label="Motor gol" checked={engineSale.baseIds.every(id => selectedParts.includes(id))}
          onPress={() => setSelectedParts(engineSale.baseIds)} />}
        {assemblyParts.map(item => <Choice key={item.id} label={item.partName} checked={selectedParts.includes(item.id)}
          onPress={() => setSelectedParts(current => current.includes(item.id) ? current.filter(id => id !== item.id) : [...current, item.id])} />)}
        {!!selectedParts.length && (!engineSale || selectedParts.some(id => engineSale.coreIds.includes(id))) && <Choice label={engineSale ? 'Trimite piesele rămase în De postat' : 'Dezmembrează restul în De postat'} checked={dismantleRemaining}
          onPress={() => setDismantleRemaining(!dismantleRemaining)} />}
        {!!selectedParts.length && <Text>Prețul introdus se aplică selecției. Verifică prețul ansamblului rămas.</Text>}
      </View>}
      {units.length > 1 && !needsExact && <Button title={manualUnits ? 'Folosește ordinea din stoc' : 'Alege unități exacte'}
        color={theme.anthracite} onPress={() => setManualUnits(!manualUnits)} />}
      {distinct && <>
        <QuantityStep label="Inspectează unitatea nr." value={unitIndex} max={units.length} onChange={setUnitIndex} />
        {unit && <Choice label={`Include ${unit.label}`} checked={!!selection[unit.id]} onPress={() => setSelection(current => ({ ...current, [unit.id]: !current[unit.id] }))} />}
        <Text>Unități selectate: {chosen.map(item => item.label).join(', ') || '—'}</Text>
      </>}
      {!part.ensemble && !!unit?.components.length && (!distinct || selection[unit.id]) && <View style={styles.card}>
        <View style={styles.row}>
          {saleModes.map(([mode, label]) => <Choice radio key={mode} label={label} checked={pick.mode === mode} onPress={() => setPick({
            mode, components: mode === 'partial' ? unit.components.map(item => item.id) : [],
          })} />)}
        </View>
        {pick.mode === 'partial' && <Button title="Selectează tot" onPress={() => setPick({ ...pick, components: unit.components.map(item => item.id) })} />}
        {(pick.mode === 'accessory' ? flattenComponents(unit.components) : unit.components).map(item => {
          const checked = pick.components.includes(item.id);
          const label = [componentLabel(item), item.codes?.join(', '), item.details].filter(Boolean).join(' · ');
          return !['partial', 'accessory'].includes(pick.mode) ? <Text key={item.id}>{label}</Text> : <Choice key={item.id} label={label} checked={checked}
            onPress={() => setPick({ ...pick, components: checked ? pick.components.filter(id => id !== item.id) : pick.mode === 'accessory' ? [item.id] : [...pick.components, item.id] })} />;
        })}
      </View>}
      <SmartInput label={`Preț vânzare pe bucată (${currency})`} value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
      {currency !== 'RON' && <SmartInput label={`Curs ${currency} → RON`} value={exchangeRate} onChangeText={setExchangeRate} keyboardType="decimal-pad" />}
      <CustomerFields sales={customerSales} name={customerName} phone={customerPhone} onName={setCustomerName} onPhone={setCustomerPhone} />
      {!part.ensemble && <QuantityStep label="Cantitate vândută" value={quantity} max={units.length} onChange={setQuantity} />}
      <Text style={styles.title}>Total {Number.isFinite(total) ? total.toFixed(2) : '—'} {currency}</Text>
      <Button title={busy ? 'Se salvează…' : 'Confirmă vânzarea'} disabled={busy} color={theme.ruby} onPress={confirm} />
      <Button title="Anulează" disabled={busy} onPress={dismiss} />
    </PageScroll>
  </Modal>;
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 8, gap: 8, flexGrow: 1, backgroundColor: theme.background },
  card: { borderWidth: 1, borderColor: theme.border, padding: 8, borderRadius: 8, gap: 4, backgroundColor: theme.surface },
  title: { color: theme.text, fontSize: 18, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  choice: { padding: 10, borderWidth: 1, borderRadius: 6, borderColor: theme.border, minHeight: 44 },
  checked: { borderColor: theme.success, backgroundColor: theme.successSurface },
});
