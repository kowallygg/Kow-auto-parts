import QrInput from './components/QrInput';
import { canonicalQr } from './domain/qr';
import { bodyworkDetails, enabledLabels } from './domain/bodywork';
import PageScroll from './components/PageScroll';
import AppHeader, { useRouteBack, confirmDiscard } from './components/AppHeader';
import { FormCheckbox } from './components/SpecialFormFields';
import { Button, Text, View } from './components/Chrome';
import QrScannerScreen from './QrScannerScreen';
import { Modal } from 'react-native';
import React, { useRef, useState } from 'react';
import { Alert } from 'react-native';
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
  const [scanner, setScanner] = useState(false);
  const [separateAssembly, setSeparateAssembly] = useState(false);
  const [newQr, setNewQr] = useState('');
  const returnPart = (destination, extra) => {
    const qr = newQr && canonicalQr(newQr);
    if (newQr && !qr) throw new Error('Introdu un cod între KOW-1 și KOW-99999999.');
    return onReturn({ destination, reason, newQr: qr, ...extra });
  };
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  useRouteBack(() => {
    if (scanner) setScanner(false);
    else if (mode && !busy) confirmDiscard(!!(reason || newQr || (mode === 'edit' &&
      (date !== sale.date || price !== String(sale.unitPrice ?? 0) || customerName !== (sale.customerName || '') ||
       customerPhone !== (sale.customerPhone || '') || rate !== String(sale.exchangeRate ?? '')))), () => setMode(''));
    else if (!busy) goBack();
    return true;
  });
  const run = async action => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try { await action(); setMode(''); setReason(''); }
    catch (error) { Alert.alert('Operațiunea nu a fost salvată', error.message); }
    finally { lock.current = false; setBusy(false); }
  };
  return <PageScroll keyboardShouldPersistTaps="handled" contentContainerStyle={{
    padding: 16, paddingTop: 8, gap: 9, flexGrow: 1, backgroundColor: theme.background,
  }}>
    <Text style={{ fontSize: 24, fontWeight: '800' }}>{part.partName}</Text>
    <PhotoGallery photos={allPartPhotos(sale.originalPart || part)} />
    <View style={{ padding: 12, borderRadius: 12, backgroundColor: theme.surface, gap: 5 }}>
      <Text>{archived ? 'Vânzare arhivată · ' : ''}{sale.date || 'Dată necunoscută'}</Text>
      <Text>Client: {sale.customerName || '—'} · {sale.customerPhone || '—'}</Text>
      <Text>QR: {qrOf(part)} · Cantitate: {sale.quantity || 0}</Text>
      <Text>{[part.carMake, part.carModel, part.year, part.oemCode, part.producerCode].filter(Boolean).join(' · ')}</Text>
      <Text>{[part.lotName || part.lotId, part.donorCarName, part.location, part.defectDetails].filter(Boolean).join(' · ')}</Text>
      <Text>{sale.accessorySource ? '' : `Preț inițial: ${currencyText(sale.originalUnitPrice, sale.currency)} · `}Preț vânzare: {currencyText(sale.unitPrice, sale.currency)}</Text>
      <Text>Total: {currencyText(sale.total, sale.currency)}</Text>
      {!!part.speakerModel && <Text>Marcă / model difuzor: {part.speakerModel}</Text>}
      {bodyworkDetails(part.bodywork).map(([label, value], index) => <Text key={index}>{label}: {value}</Text>)}
      {!!enabledLabels(part.accessoryAttributes).length && <Text>{enabledLabels(part.accessoryAttributes).join(' · ')}</Text>}
      {sale.units?.map(unit => <Text key={unit.id}>{unit.label}: {unit.components.map(item => part.bodywork
        ? [componentLabel(item), ...(item.speakerModel ? [item.speakerModel] : []), ...(item.codes || []), ...enabledLabels(item.attributes)].join(' · ') : componentLabel(item)).join(', ') || 'fără accesorii'}</Text>)}
      {!!sale.returnedAt && <Text style={{ color: theme.danger }}>Returnată la {sale.returnedAt} · {sale.returnReason} · {sale.returnExplanation}</Text>}
    </View>
    <Button title="Editează vânzarea" color={theme.anthracite} onPress={() => { setReason(''); setMode('edit'); }} />
    {!sale.returnedAt && <Button title="Anulare / retur" color={theme.ruby} onPress={() => { setReason(''); setMode('return'); }} />}
    {!sale.assemblyItems && <Button title="Adaugă din nou în stoc" color={theme.success} onPress={onRestock} />}
    {!!mode && <SmartInput label="Motiv" value={reason} onChangeText={setReason} />}
    {mode === 'edit' && <>
      <SmartInput label="Dată (AAAA-LL-ZZ sau ISO)" value={date} onChangeText={setDate} />
      <SmartInput label="Client" value={customerName} onChangeText={setName} />
      <SmartInput label="Telefon client" value={customerPhone} onChangeText={setPhone} keyboardType="phone-pad" />
      <SmartInput label="Preț vânzare" value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
      {sale.currency && sale.currency !== 'RON' && <SmartInput label="Curs spre RON" value={rate} onChangeText={setRate} keyboardType="decimal-pad" />}
      <Button title="Salvează corecția" color={theme.success} disabled={busy || !price.trim()} onPress={() => run(() => onEdit({
        date, customerName, customerPhone, reason, unitPrice: Number(price.replace(',', '.')), exchangeRate: Number(rate.replace(',', '.')),
      }))} />
    </>}
    {mode === 'return' && <>
      {!!sale.assemblyItems?.length && <FormCheckbox label="Returnează separat de ansamblu" checked={separateAssembly}
        onPress={() => setSeparateAssembly(!separateAssembly)} />}
      <Text>QR actual: {qrOf(part)}</Text>
      <QrInput label="QR nou, doar dacă originalul e indisponibil" value={newQr} onChangeText={setNewQr} />
      <Button title="Scanează QR nou" onPress={() => setScanner(true)} />
      {scanner && <Modal onRequestClose={() => setScanner(false)}>
        <AppHeader title="Scanează QR nou" onBack={() => setScanner(false)} />
        <QrScannerScreen onClose={() => setScanner(false)} onCodeScanned={code => { const value = canonicalQr(code);
          if (!value) { Alert.alert('Cod QR invalid', 'Introdu un cod între KOW-1 și KOW-99999999.'); return; }
          setNewQr(value); setScanner(false); }} />
      </Modal>}
      <Button title="Reintrodu în stoc" color={theme.success} disabled={busy} onPress={() => run(() => returnPart('stock', { separateAssembly }))} />
      <Button title="Marchează ca defectă" color={theme.danger} disabled={busy} onPress={() => run(() => returnPart('defect'))} />
    </>}
    {!!sale.audit?.length && <View style={{ gap: 6 }}>
      <Text style={{ fontWeight: '800' }}>Istoric corecții și retururi</Text>
      {sale.audit.map((item, index) => <View key={index}>
        <Text>{item.date} · {item.event} · {item.reason}</Text>
        {!!item.before && <Text>Anterior: {item.before.date || '—'} · {item.before.customerName || '—'} · {currencyText(item.before.total, sale.currency)}</Text>}
      </View>)}
    </View>}
  </PageScroll>;
}
