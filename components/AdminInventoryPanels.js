import React, { useState } from 'react';
import { Alert, Modal } from 'react-native';
import { Button, Text } from './Chrome';
import { FinanceCard } from './FinanceCards';
import SmartInput from './SmartInput';
import QrInput from './QrInput';
import LocationFields from './LocationFields';
import { canonicalQr, sameQr, qrKey } from '../domain/qr';
import { assignInventoryQr, moveLocations, qrAudit } from '../domain/adminInventory';
import QrScannerScreen from '../QrScannerScreen';
import { matchesPart } from '../partSearch';
import { identity } from '../domain/inventory';

export function AdminLocations({ stock, cars, mutate }) {
  const [query, setQuery] = useState('');
  const [location, setLocation] = useState({});
  const [onlyType, setType] = useState('');
  const affected = stock.filter(part => Number(part.quantity ?? 1) > 0 &&
    (!onlyType || part.locationType === onlyType) && matchesPart(part, query));
  return <FinanceCard>
    <SmartInput label="Filtrează după categorie, piesă, cod sau locație" value={query} onChangeText={setQuery} />
    <Button title={onlyType ? 'Locație sursă · ' + onlyType : 'Toate locațiile sursă'} onPress={() => setType('')} />
    {[...new Set(stock.map(part => part.locationType).filter(Boolean))].map(type =>
      <Button key={type} title={'Sursă · ' + type} onPress={() => setType(type)} />)}
    <Text>Destinație</Text>
    <LocationFields value={location} onChange={patch => setLocation(current => ({ ...current, ...patch }))} cars={cars} stock={stock} />
    <Text>{affected.length} poziții afectate</Text>
    {affected.map(part => <Text key={part.id}>{part.partName} · {part.location || '—'}</Text>)}
    <Button title="Mută selecția" disabled={!location.locationType || !affected.length} onPress={() => Alert.alert('Confirmă mutarea', `${affected.length} poziții de stoc`, [
      { text: 'Renunță', style: 'cancel' }, { text: 'Mută', onPress: () => mutate(state =>
        moveLocations(state, affected.map(part => part.id), location)).catch(error => Alert.alert('Mutare eșuată', error.message)) },
    ])} />
  </FinanceCard>;
}

export function AdminQr({ stock, mutate, openPart, sessions, saveSessions }) {
  const rows = stock.filter(row => Number(row.quantity ?? 1) > 0);
  const audit = qrAudit(rows);
  const [mode, setMode] = useState('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [input, setInput] = useState('');
  const [scanner, setScanner] = useState(false);
  const [session, setSession] = useState(null);
  const addScan = code => {
    setScanner(false);
    if (!session) {
      if (selected) setInput(canonicalQr(code) || selected.qrCode || '');
      else setQuery(code);
      return;
    }
    const match = rows.find(row => row.qrCode && sameQr(row.qrCode, code));
    setSession(current => current.scans.some(item => sameQr(item.code, code)) ? current : {
      ...current, scans: [...current.scans, { code, partId: match?.id }],
    });
  };
  const expected = session?.expected || [];
  const found = new Set((session?.scans || []).map(scan => scan.partId).filter(Boolean));
  const unknown = session?.scans.filter(scan => scan.partId == null) || [];
  const visible = (mode === 'missing' ? audit.missing : mode === 'duplicates' ? audit.duplicates : rows)
    .filter(row => !query || sameQr(row.qrCode, query) || matchesPart(row, query));
  return <FinanceCard>
    <QrInput search label="Caută QR" value={query} onChangeText={setQuery} />
    <Button title="Scanează QR" onPress={() => setScanner(true)} />
    {scanner && <Modal onRequestClose={() => setScanner(false)}><QrScannerScreen onClose={() => setScanner(false)} onCodeScanned={addScan} /></Modal>}
    <Button title={`Fără QR · ${audit.missing.length}`} onPress={() => setMode(mode === 'missing' ? 'all' : 'missing')} />
    <Button title={`Duplicate · ${audit.duplicates.length}`} onPress={() => setMode(mode === 'duplicates' ? 'all' : 'duplicates')} />
    {!session ? <Button title="Începe inventarul fizic" onPress={() => setSession({
      id: identity(), date: new Date().toISOString(), scans: [], expected: rows.filter(row => row.qrCode).map(row => ({ id: row.id, name: row.partName, code: qrKey(row.qrCode) })),
    })} /> : <>
      <Text>{found.size}/{expected.length} găsite · {unknown.length} necunoscute</Text>
      {expected.filter(item => !found.has(item.id)).map(item => <Text key={item.id}>Negăsit · {item.name}</Text>)}
      {unknown.map(item => <Text key={item.code}>Necunoscut · {item.code}</Text>)}
      <Button title="Încheie inventarul fizic" onPress={() => Alert.alert('Închei sesiunea?', 'Se salvează raportul sesiunii.', [
        { text: 'Continuă scanarea', style: 'cancel' }, { text: 'Încheie', onPress: async () => {
          try { await saveSessions([{ ...session, endedAt: new Date().toISOString() }, ...sessions]); setSession(null); }
          catch (error) { Alert.alert('Eroare', error.message); }
        } },
      ])} />
    </>}
    {sessions.map(item => <Text key={item.id}>{item.date.slice(0, 10)} · {item.scans.length} scanări · {item.expected.length} așteptate</Text>)}
    {visible.map(row => <React.Fragment key={row.id}>
      <Button title={[row.partName, row.qrCode || 'Fără QR'].join(' · ')} onPress={() => openPart(row)} />
      <Button title={`Remediază QR · ${row.partName}`} onPress={() => { setInput(row.qrCode || ''); setSelected(row); }} />
    </React.Fragment>)}
    {selected && <>
      <QrInput label="QR nou" value={input} onChangeText={setInput} />
      <Button title="Confirmă QR" onPress={async () => {
        try { await mutate(state => assignInventoryQr(state, selected.id, input)); setSelected(null); }
        catch (error) { Alert.alert('QR invalid', error.message); }
      }} />
    </>}
  </FinanceCard>;
}
