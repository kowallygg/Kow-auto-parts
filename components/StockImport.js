import React, { useState } from 'react';
import { Alert } from 'react-native';
import { Button, Text } from './Chrome';
import { FinanceCard } from './FinanceCards';
import { parseCsv } from '../domain/csv';
import { categoryTree } from '../domain/categoryAdmin';
import { importStock, previewStockImport } from '../domain/importStock';

const columns = [['partName', 'Denumire'], ['qrCode', 'QR'], ['price', 'Preț'], ['location', 'Locație'],
  ['quantity', 'Cantitate'], ['carMake', 'Marcă'], ['carModel', 'Model'], ['oemCode', 'OEM']];

export default function StockImport({ categories, readSnapshot, mutate }) {
  const [file, setFile] = useState(null);
  const [mapping, setMapping] = useState({});
  const [field, setField] = useState('');
  const [category, setCategory] = useState('');
  const [preview, setPreview] = useState(null);
  const choose = async () => {
    try {
      const picker = await import('expo-document-picker');
      const result = await picker.getDocumentAsync({ type: ['text/csv', 'text/plain', 'application/octet-stream'], copyToCacheDirectory: true });
      if (result.canceled) return;
      const fs = await import('expo-file-system');
      const uri = result.assets[0].uri;
      if ((await fs.getInfoAsync(uri)).size > 10 * 1024 * 1024) throw new Error('Fișierul CSV depășește 10 MB.');
      setFile(parseCsv(await fs.readAsStringAsync(uri)));
      setPreview(null); setMapping({});
    } catch (error) { Alert.alert('Fișier CSV invalid', error.message); }
  };
  return <FinanceCard>
    <Button title="Importă piese din CSV" onPress={choose} />
    {file && <>
      <Text>{file.length - 1} rânduri</Text>
      {categoryTree(categories).map(row => <Button key={row.id} title={row.id === category ? '✓ ' + row.name : row.name}
        onPress={() => { setCategory(row.id); setPreview(null); }} />)}
      {columns.map(([key, label]) => <React.Fragment key={key}>
        <Button title={label + ' · ' + (file[0][mapping[key]] || 'Nemapat')} onPress={() => setField(field === key ? '' : key)} />
        {field === key && file[0].map((name, index) => <Button key={index} title={name || String(index + 1)} onPress={() => {
          setMapping(current => ({ ...current, [key]: index })); setField(''); setPreview(null);
        }} />)}
      </React.Fragment>)}
      <Button title="Previzualizează importul" onPress={async () => {
        try { setPreview(previewStockImport((await readSnapshot()).inventory, file.slice(1), mapping, category, categories)); }
        catch (error) { Alert.alert('Mapare invalidă', error.message); }
      }} />
    </>}
    {preview && <>
      <Text>{preview.parts.length} piese · {preview.errors.length} erori</Text>
      {preview.errors.slice(0, 60).map(error => <Text key={error}>{error}</Text>)}
      {preview.parts.slice(0, 12).map(row => <Text key={row.id}>{row.partName} · {row.qrCode} · {row.price}</Text>)}
      <Button title="Confirmă importul" disabled={!!preview.errors.length || !preview.parts.length} onPress={() =>
        Alert.alert('Importă piesele?', `${preview.parts.length} înregistrări noi`, [
          { text: 'Renunță', style: 'cancel' }, { text: 'Importă', onPress: async () => {
            try {
              await mutate(state => importStock(state, previewStockImport(state, file.slice(1), mapping, category, categories)));
              setPreview(null); setFile(null);
            } catch (error) { Alert.alert('Import eșuat', error.message); }
          } },
        ])} />
    </>}
  </FinanceCard>;
}
