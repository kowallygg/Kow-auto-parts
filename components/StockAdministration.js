import React, { useRef, useState } from 'react';
import { Alert } from 'react-native';
import { Button, Text } from './Chrome';
import { FinanceCard } from './FinanceCards';
import { FormCheckbox } from './SpecialFormFields';
import SmartInput from './SmartInput';
import { deleteListings, resetSalesHistory } from '../domain/stockAdministration';
import { makeBackup, verifyBackupFile } from '../services/backupFiles';

export default function StockAdministration({ stock, readSnapshot, mutate }) {
  const [mode, setMode] = useState('manual');
  const [scope, setScope] = useState('');
  const [manual, setManual] = useState([]);
  const [confirmation, setConfirmation] = useState('');
  const [result, setResult] = useState('');
  const busy = useRef(false);
  const active = stock.filter(row => Number(row.quantity ?? 1) > 0);
  const rows = active.filter(row => mode === 'all' || (mode === 'manual' ? manual.includes(row.id) :
    mode === 'category' ? row.category === scope : JSON.stringify([row.category, row.subcategory]) === scope));
  const options = new Map(active.flatMap(row => mode === 'category' && row.category ? [[row.category, row.categoryName || row.category]]
    : mode === 'subcategory' && row.subcategory ? [[JSON.stringify([row.category, row.subcategory]), row.subcategoryName || row.subcategory]] : []));
  const operation = async (label, preview, transform) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const current = await readSnapshot();
      if (JSON.stringify(current.inventory) !== preview) throw new Error('Inventarul s-a schimbat după previzualizare.');
      transform(current.inventory);
      const uri = await makeBackup(current, { includePhotos: true, onProgress: value => setResult('Backup · ' + value + '%'), cancelled: () => false });
      await verifyBackupFile(uri);
      await mutate(state => {
        if (JSON.stringify(state) !== preview) throw new Error('Inventarul s-a schimbat. Refă previzualizarea.');
        return transform(state);
      });
      setResult(label + ' · backup verificat ' + uri.split('/').at(-1));
      setManual([]);
      setConfirmation('');
    } catch (error) { setResult(error.message); }
    finally { busy.current = false; }
  };
  const preview = async reset => {
    try {
      const { inventory } = await readSnapshot();
      const ids = rows.map(row => row.id);
      if (!reset) deleteListings(inventory, ids);
      const count = inventory.sales.length + inventory.archivedSales.length;
      const label = reset ? 'Resetează istoricul' : 'Mută anunțurile în coș';
      Alert.alert(label, reset ? `${count} vânzări și ${inventory.returnAudit?.length || 0} retururi. Cantitățile din stoc se păstrează.`
        : `${ids.length} anunțuri selectate. Piesele și fotografiile rămân recuperabile din coș.`, [
        { text: 'Renunță', style: 'cancel' },
        { text: 'Confirmă', style: 'destructive', onPress: () => operation(label, JSON.stringify(inventory), reset ? resetSalesHistory : state => deleteListings(state, ids)) },
      ]);
    } catch (error) { setResult(error.message); }
  };
  return <FinanceCard>
    {[['manual', 'Selecție manuală'], ['all', 'Toate anunțurile'], ['category', 'Categorie'], ['subcategory', 'Subcategorie']]
      .map(([id, name]) => <Button key={id} title={name} onPress={() => { setMode(id); setScope(''); }} />)}
    {[...options].map(([id, name]) => <Button key={id} title={name} onPress={() => setScope(id)} />)}
    {mode === 'manual' && active.map(part => <FormCheckbox key={part.id} label={part.partName} checked={manual.includes(part.id)}
      onPress={() => setManual(current => current.includes(part.id) ? current.filter(id => id !== part.id) : [...current, part.id])} />)}
    <Text>{rows.length} anunțuri selectate</Text>
    {rows.map(part => <Text key={part.id}>{part.partName} · {part.qrCode || 'Fără QR'}</Text>)}
    <Button title="Previzualizează ștergerea" disabled={!rows.length} onPress={() => preview(false)} />
    <SmartInput label="Scrie RESET pentru istoricul vânzărilor" value={confirmation} onChangeText={setConfirmation} />
    <Button title="Previzualizează resetarea vânzărilor" disabled={confirmation !== 'RESET'} onPress={() => preview(true)} />
    {!!result && <Text>{result}</Text>}
  </FinanceCard>;
}
