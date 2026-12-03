import React, { useRef, useState } from 'react';
import { Alert, Button, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { componentLabel, identity, unitsOf } from '../domain/inventory';
import SmartInput from './SmartInput';

const modes = [['complete', 'Complet'], ['bare', 'Gol'], ['partial', 'Accesorii selectate']];

function Choice({ label, checked, onPress, radio = false }) {
  return <Pressable style={[styles.choice, checked && styles.checked]} accessibilityRole={radio ? 'radio' : 'checkbox'}
    accessibilityState={{ checked }} onPress={onPress}><Text>{label}</Text></Pressable>;
}

export default function SaleModal({ part, onClose, onSell }) {
  const units = unitsOf(part);
  const initialPrice = String(part.price || '0').match(/\d+(?:[.,]\d+)?/)?.[0] || '0';
  const currency = part.currency || String(part.price || '').match(/\b(RON|EUR|GBP)\b/)?.[0] || 'RON';
  const [selected, setSelected] = useState(units.length === 1 ? { [units[0].id]: { mode: 'complete', components: [] } } : {});
  const [price, setPrice] = useState(initialPrice);
  const [exchangeRate, setExchangeRate] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const operation = useRef(identity());
  const saving = useRef(false);
  const unitPrice = Number(price.replace(',', '.'));
  const picks = units.filter(unit => selected[unit.id]).map(unit => ({ id: unit.id, ...selected[unit.id] }));
  const total = unitPrice * picks.length;
  const rate = currency === 'RON' ? 1 : Number(exchangeRate.replace(',', '.'));
  const setPick = (id, value) => setSelected(current => {
    const next = { ...current };
    if (value) next[id] = value;
    else delete next[id];
    return next;
  });

  const confirm = async () => {
    if (saving.current) return;
    if (!picks.length || !price.trim() || !Number.isFinite(unitPrice) || unitPrice < 0 ||
        !Number.isFinite(rate) || rate <= 0 || !customerName.trim() || !customerPhone.trim() ||
        picks.some(pick => pick.mode === 'partial' && !pick.components.length)) {
      Alert.alert('Date incomplete', 'Verifică unitățile, accesoriile, prețul și datele clientului.');
      return;
    }
    saving.current = true;
    setBusy(true);
    try {
      await onSell({
        id: operation.current, partId: part.id, partName: part.partName, units: picks, quantity: picks.length,
        unitPrice, exchangeRate: rate, customerName: customerName.trim(), customerPhone: customerPhone.trim(),
      });
      onClose();
      Alert.alert('Vânzare înregistrată', 'Stocul și ciornele au fost actualizate.');
    } catch (error) {
      Alert.alert('Vânzarea nu a fost salvată', error.message);
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  return <Modal onRequestClose={() => { if (!saving.current) onClose(); }} animationType="slide">
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      <Text style={styles.title}>Înregistrează vânzarea</Text>
      {units.map(unit => {
        const pick = selected[unit.id];
        return <View key={unit.id} style={styles.card}>
          <Choice label={unit.label} checked={!!pick} onPress={() => setPick(unit.id, pick ? null : { mode: 'complete', components: [] })} />
          {!!pick && !!unit.components.length && <>
            <View style={styles.row}>
              {modes.map(([mode, label]) => <Choice radio key={mode} label={label} checked={pick.mode === mode}
                onPress={() => setPick(unit.id, { ...pick, mode })} />)}
            </View>
            {unit.components.map(item => {
              const checked = pick.components.includes(item.id);
              const label = [componentLabel(item), item.codes?.join(', '), item.details].filter(Boolean).join(' · ');
              return pick.mode !== 'partial' ? <Text key={item.id}>{label}</Text> : <Choice key={item.id} label={label} checked={checked}
                onPress={() => setPick(unit.id, { ...pick, components: checked ? pick.components.filter(id => id !== item.id) : [...pick.components, item.id] })} />;
            })}
          </>}
        </View>;
      })}
      <SmartInput label={`Preț efectiv pe bucată (${currency})`} value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
      {currency !== 'RON' && <SmartInput label={`Curs ${currency} → RON`} value={exchangeRate} onChangeText={setExchangeRate} keyboardType="decimal-pad" />}
      <SmartInput label="Client" value={customerName} onChangeText={setCustomerName} />
      <SmartInput label="Telefon client" value={customerPhone} onChangeText={setCustomerPhone} keyboardType="phone-pad" />
      <Text style={styles.title}>Total {Number.isFinite(total) ? total.toFixed(2) : '—'} {currency}</Text>
      <Button title={busy ? 'Se salvează…' : 'Confirmă vânzarea'} disabled={busy} color="#15803d" onPress={confirm} />
      <Button title="Anulează" disabled={busy} onPress={onClose} />
    </ScrollView>
  </Modal>;
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 44, gap: 8, flexGrow: 1, backgroundColor: '#fff' },
  card: { borderWidth: 1, borderColor: '#cbd5e1', padding: 8, borderRadius: 8, gap: 4 },
  title: { color: '#0f172a', fontSize: 18, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  choice: { padding: 10, borderWidth: 1, borderRadius: 6, borderColor: '#cbd5e1', minHeight: 40 },
  checked: { borderColor: '#15803d', backgroundColor: '#dcfce7' },
});
