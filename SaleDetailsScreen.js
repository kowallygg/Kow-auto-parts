import React, { useRef, useState } from 'react';
import { Alert, Button, ScrollView, Text, View } from 'react-native';
import SmartInput from './components/SmartInput';
import { PhotoGallery } from './components/PhotoManager';
import { currencyText } from './components/HistoryList';
import { allPartPhotos, componentLabel, qrOf } from './domain/inventory';
import { theme } from './config/theme';

export default function SaleDetailsScreen({ sale, part, archived, onEdit, onReturn, onRestock, goBack }) {
  const [mode, setMode] = useState('');
  const [date, setDate] = useState(sale.date || '');
  const [price, setPrice] = useState(String(sale.unitPrice ?? 0));
  const [rate, setRate] = useState(String(sale.exchangeRate ?? ''));
  const [customerName, setName] = useState(sale.customerName || '');
  const [customerPhone, setPhone] = useState(sale.customerPhone || '');
  const [reason, setReason] = useState('');
  const [explanation, setExplanation] = useState('');
  const [newQr, setNewQr] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const run = async action => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try { await action(); setMode(''); setReason(''); }
    catch (error) { Alert.alert('Operațiunea nu a fost salvată', error.message); }
    finally { lock.current = false; setBusy(false); }
  };
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{
    padding: 16, paddingTop: 44, gap: 9, flexGrow: 1, backgroundColor: theme.background,
  }}>
    <Button title="Înapoi" color={theme.anthracite} onPress={goBack} />
    <Text style={{ fontSize: 24, fontWeight: '800' }}>{part.partName}</Text>
    <PhotoGallery photos={allPartPhotos(sale.originalPart || part)} />
    <View style={{ padding: 12, borderRadius: 12, backgroundColor: theme.surface, gap: 5 }}>
      <Text>{archived ? 'Vânzare arhivată · ' : ''}{sale.date || 'Dată necunoscută'}</Text>
      <Text>Client: {sale.customerName || '—'} · {sale.customerPhone || '—'}</Text>
      <Text>QR: {qrOf(part)} · Cantitate: {sale.quantity || 0}</Text>
      <Text>{[part.carMake, part.carModel, part.year, part.oemCode, part.producerCode].filter(Boolean).join(' · ')}</Text>
      <Text>{[part.lotName || part.lotId, part.donorCarName, part.location, part.defectDetails].filter(Boolean).join(' · ')}</Text>
      <Text>Preț inițial: {currencyText(sale.originalUnitPrice, sale.currency)} · Preț efectiv: {currencyText(sale.unitPrice, sale.currency)}</Text>
      <Text>Total: {currencyText(sale.total, sale.currency)}</Text>
      {sale.units?.map(unit => <Text key={unit.id}>{unit.label}: {unit.components.map(componentLabel).join(', ') || 'fără accesorii'}</Text>)}
      {!!sale.returnedAt && <Text style={{ color: theme.danger }}>Returnată la {sale.returnedAt} · {sale.returnReason} · {sale.returnExplanation}</Text>}
    </View>
    <Button title="Editează vânzarea" color={theme.anthracite} onPress={() => { setReason(''); setMode('edit'); }} />
    {!sale.returnedAt && <Button title="Anulare / retur" color={theme.ruby} onPress={() => { setReason(''); setMode('return'); }} />}
    <Button title="Adaugă din nou în stoc" color={theme.success} onPress={onRestock} />
    {!!mode && <SmartInput label="Motiv" value={reason} onChangeText={setReason} />}
    {mode === 'edit' && <>
      <SmartInput label="Dată (AAAA-LL-ZZ sau ISO)" value={date} onChangeText={setDate} />
      <SmartInput label="Client" value={customerName} onChangeText={setName} />
      <SmartInput label="Telefon client" value={customerPhone} onChangeText={setPhone} keyboardType="phone-pad" />
      <SmartInput label="Preț efectiv" value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
      {sale.currency && sale.currency !== 'RON' && <SmartInput label="Curs spre RON" value={rate} onChangeText={setRate} keyboardType="decimal-pad" />}
      <Button title="Salvează corecția" color={theme.success} disabled={busy || !price.trim()} onPress={() => run(() => onEdit({
        date, customerName, customerPhone, reason, unitPrice: Number(price.replace(',', '.')), exchangeRate: Number(rate.replace(',', '.')),
      }))} />
    </>}
    {mode === 'return' && <>
      <SmartInput label="Explicații" value={explanation} onChangeText={setExplanation} multiline />
      <SmartInput label="QR nou, doar dacă originalul e indisponibil" value={newQr} onChangeText={setNewQr} autoCapitalize="none" />
      <Button title="Reintrodu în stoc" color={theme.success} disabled={busy} onPress={() => run(() => onReturn({ destination: 'stock', reason, explanation, newQr }))} />
      <Button title="Marchează ca defectă" color={theme.danger} disabled={busy} onPress={() => run(() => onReturn({ destination: 'defect', reason, explanation }))} />
    </>}
    {!!sale.audit?.length && <View style={{ gap: 6 }}>
      <Text style={{ fontWeight: '800' }}>Istoric corecții și retururi</Text>
      {sale.audit.map((item, index) => <View key={index}>
        <Text>{item.date} · {item.event} · {item.reason}</Text>
        {!!item.before && <Text>Anterior: {item.before.date || '—'} · {item.before.customerName || '—'} · {currencyText(item.before.total, sale.currency)}</Text>}
      </View>)}
    </View>}
  </ScrollView>;
}
