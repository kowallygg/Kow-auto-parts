import StockAdministration from './StockAdministration';
import StockImport from './StockImport';
import { inventoryWorkbook } from '../domain/xlsx';
import { fromByteArray } from 'base64-js';
import { reportFinance } from '../domain/reporting';
import AdminCategories from './AdminCategories';
import { SecuritySettings } from './AppLock';
import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import Constants from 'expo-constants';
import PageScroll from './PageScroll';
import AppHeader, { useRouteBack } from './AppHeader';
import { Button, Text } from './Chrome';
import SmartInput from './SmartInput';
import { FinanceCard } from './FinanceCards';
import { categoryRegistry, bodyworkSubcategories } from '../config/categories';
import { expenseNames } from '../domain/reporting';
import { fold, identity } from '../domain/inventory';
import { portablePhotos } from '../domain/portableBackup';
import { inventoryCsv } from '../domain/csv';
import BackupSettings from './BackupSettings';
import AdminForms from './AdminForms';
import { AdminLocations, AdminQr } from './AdminInventoryPanels';
import { shareFile } from '../services/backupFiles';

const pages = [
  ['stock-admin', 'Administrare stoc', 'Selecție de anunțuri și istoric vânzări', 'box'],
  ['database', 'Bază de date', 'Inventar, fotografii și backup ZIP', 'box'],
  ['categories', 'Administrare categorii', 'Categorii și subcategorii ale inventarului', 'layers'],
  ['catalog', 'Date memorate', 'Liste folosite în formulare', 'file'],
  ['locations', 'Administrare locații', 'Verifică și mută înregistrări', 'pin'],
  ['qr', 'Administrare QR', 'Verifică etichetele și inventarul fizic', 'scan'],
  ['forms', 'Configurare formulare', 'Editează rubricile dinamice', 'edit'],
  ['finance', 'Setări financiare', 'Denumiri de cheltuieli și informații despre cursuri', 'report'],
  ['contacts', 'Clienți și furnizori', 'Contacte salvatе și istoric', 'user'],
  ['transfer', 'Import și export', 'Export CSV și restaurare locală', 'truck'],
  ['security', 'Securitate', 'Protecția arhivelor de backup', 'settings'],
  ['space', 'Spațiu de stocare', 'Dimensiuni și verificare fotografii', 'box'],
  ['about', 'Despre aplicație', 'Versiune și diagnostic', 'file'],
];

const fieldsStock = [['id'], ['qrCode'], ['partName'], ['carMake'], ['carModel'], ['category'], ['subcategory'],
  ['location'], ['lotId'], ['donorCarId'], ['price'], ['currency'], ['quantity'], ['customFields']];
const fieldsSales = [['id'], ['partId'], ['qrCode'], ['date'], ['quantity'], ['total'], ['currency'], ['exchangeRate'],
  ['lotId'], ['donorCarId'], ['returnedAt']];

function CatalogPage({ readSnapshot, storage, financial = false }) {
  const [data, setData] = useState({});
  const [key, setKey] = useState(financial ? '@kow_catalog_expense-name' : null);
  const [query, setQuery] = useState('');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { readSnapshot().then(snapshot => setData(snapshot.settings)).catch(failure => setError(failure.message)); }, []);
  const rows = key ? data[key] || [] : [];
  return <FinanceCard>
    {financial ? <Text>Cursurile salvate rămân atașate tranzacțiilor. Rapoartele agregate sunt în lei.</Text> :
      Object.keys(data).filter(name => name.startsWith('@kow_catalog_')).map(name => <Button key={name}
        title={name.slice(13)} onPress={() => setKey(name)} />)}
    {key && <>
      <SmartInput label="Caută în listă" value={query} onChangeText={setQuery} />
      {[...new Set([...(financial ? expenseNames : []), ...rows.map(row => row.value)])].filter(row => fold(row).includes(fold(query)))
        .map(row => <Text key={row}>{row}</Text>)}
      <SmartInput label="Valoare nouă" value={value} onChangeText={setValue} />
      <Button title="Adaugă valoare" disabled={!value.trim()} onPress={async () => {
        if (rows.some(row => fold(row.value) === fold(value))) return;
        const next = [...rows, { value: value.trim(), label: '' }];
        try { await storage.setItem(key, JSON.stringify(next)); setData(current => ({ ...current, [key]: next })); setValue(''); }
        catch (failure) { setError(failure.message); }
      }} />
    </>}
    {!!error && <Text>{error}</Text>}
  </FinanceCard>;
}

function Contacts({ sales, expenses, contacts, save }) {
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState(null);
  const recorded = [...new Map([...sales.map(sale => ({ name: sale.customerName, phone: sale.customerPhone, type: 'Client' })),
    ...expenses.map(row => ({ name: row.supplier, type: 'Furnizor' }))].filter(row => row.name)
    .map(row => [JSON.stringify([row.name, row.phone, row.type]), row])).values()];
  return <FinanceCard>
    <SmartInput label="Caută contact" value={query} onChangeText={setQuery} />
    {[...contacts, ...recorded.filter(row => !contacts.some(item => item.name === row.name && (item.phone || '') === (row.phone || '') && item.type === row.type))]
      .filter(row => fold([row.name, row.phone].join(' ')).includes(fold(query))).map((row, i) =>
        <Button key={row.id || i} title={[row.name, row.phone, row.type, row.archived ? 'Arhivat' : ''].filter(Boolean).join(' · ')}
          onPress={() => setDraft({ ...row, id: row.id || identity() })} />)}
    <Button title="Contact nou" onPress={() => setDraft({ id: identity(), type: 'Client' })} />
    {draft && <>
      <SmartInput label="Nume" value={draft.name || ''} onChangeText={name => setDraft({ ...draft, name })} />
      <SmartInput label="Telefon" value={draft.phone || ''} onChangeText={phone => setDraft({ ...draft, phone })} />
      <Button title={draft.type} onPress={() => setDraft({ ...draft, type: draft.type === 'Client' ? 'Furnizor' : 'Client' })} />
      <Text>Tranzacții cu acest nume · {draft.type === 'Client' ? sales.filter(row => row.customerName === draft.name).length : expenses.filter(row => row.supplier === draft.name).length}</Text>
      {['Salvează contactul', 'Arhivează contactul'].map((label, index) => <Button key={label} title={label} disabled={!draft.name?.trim()} onPress={async () => {
        try { await save([...contacts.filter(row => row.id !== draft.id), { ...draft, archived: !!index }]); setDraft(null); }
        catch (error) { Alert.alert('Eroare', error.message); }
      }} />)}
    </>}
  </FinanceCard>;
}

function StorageInfo({ readSnapshot }) {
  const [result, setResult] = useState();
  return <FinanceCard><Button title="Verifică spațiul și referințele" onPress={async () => {
    try {
      const fs = await import('expo-file-system');
      const snapshot = await readSnapshot();
      const paths = portablePhotos(snapshot);
      let bytes = 0;
      const missing = [];
      for (const uri of paths) {
        const file = await fs.getInfoAsync(uri);
        if (!file.exists) missing.push(uri.split('/').at(-1));
        else bytes += file.size || 0;
      }
      const backups = fs.documentDirectory + 'kow-backups/';
      let backupBytes = 0;
      if ((await fs.getInfoAsync(backups)).exists) {
        for (const name of await fs.readDirectoryAsync(backups)) backupBytes += (await fs.getInfoAsync(backups + name)).size || 0;
      }
      const cache = await fs.readDirectoryAsync(fs.cacheDirectory);
      const exports = cache.filter(name => /^kow-(?:stoc|vânzări|rapoarte|diagnostic)\.(?:csv|xlsx)$/.test(name));
      let exportBytes = 0;
      for (const name of exports) exportBytes += (await fs.getInfoAsync(fs.cacheDirectory + name)).size || 0;
      const originals = fs.documentDirectory + 'kow-photos/';
      const references = new Set(paths);
      const unused = [];
      if ((await fs.getInfoAsync(originals)).exists) {
        const scan = async directory => {
          for (const name of await fs.readDirectoryAsync(directory)) {
            const uri = directory + name;
            const info = await fs.getInfoAsync(uri);
            if (info.isDirectory && /^restore-/.test(name)) await scan(uri + '/');
            else if (!info.isDirectory && !references.has(uri)) unused.push(name);
          }
        };
        await scan(originals);
      }
      setResult({ bytes, missing, backupBytes, exports, exportBytes, unused, records: JSON.stringify(snapshot).length, free: await fs.getFreeDiskStorageAsync() });
    } catch (error) { Alert.alert('Eroare', error.message); }
  }} />
    {result && <>
      <Text>Fotografii · {result.bytes} B</Text><Text>Backupuri locale · {result.backupBytes} B</Text>
      <Text>Inventar JSON · {result.records} caractere</Text><Text>Spațiu disponibil · {result.free} B</Text>
      <Text>Fișiere lipsă · {result.missing.length}</Text>{result.missing.slice(0, 40).map((name, i) => <Text key={i}>{name}</Text>)}
      <Text>Fotografii fără referință detectată · {result.unused.length}</Text>
      {result.unused.slice(0, 40).map((name, i) => <Text key={i}>{name}</Text>)}
      <Text>Cache exporturi KOW · {result.exportBytes} B</Text>
      {result.exports.map(name => <Text key={name}>{name}</Text>)}
      <Button title="Curăță numai cache-ul exporturilor" disabled={!result.exports.length} onPress={() =>
        Alert.alert('Ștergi exporturile temporare?', `${result.exports.length} fișiere afișate`, [
          { text: 'Renunță', style: 'cancel' }, { text: 'Curăță', style: 'destructive', onPress: async () => {
            try {
              const fs = await import('expo-file-system');
              for (const name of result.exports) await fs.deleteAsync(fs.cacheDirectory + name, { idempotent: true });
              setResult(current => ({ ...current, exports: [], exportBytes: 0 }));
            } catch (error) { Alert.alert('Curățare eșuată', error.message); }
          } },
        ])} />
    </>}
  </FinanceCard>;
}

export default function AdminSettings({ stock, historical, cars, lots, sales, expenses, deviceLock, mutate, openPart, readSnapshot, restore, storage, config, setConfig }) {
  const [page, setPage] = useState('');
  useRouteBack(() => {
    if (!page) return false;
    setPage('');
    return true;
  });
  const [query, setQuery] = useState('');
  const exportRows = async (rows, cols, name, excel = false) => {
    try {
      const fs = await import('expo-file-system');
      const uri = fs.cacheDirectory + 'kow-' + name + (excel ? '.xlsx' : '.csv');
      if (excel) await fs.writeAsStringAsync(uri, fromByteArray(inventoryWorkbook(rows, cols)), { encoding: 'base64' });
      else await fs.writeAsStringAsync(uri, inventoryCsv(rows, cols));
      await shareFile(uri);
    } catch (error) { Alert.alert('Export eșuat', error.message); }
  };
  return <>{page && <AppHeader title={pages.find(item => item[0] === page)?.[1]} onBack={() => setPage('')} />}
    <PageScroll header={false} contentContainerStyle={{ padding: 10, gap: 7 }}>
      {!page && pages.map(([id, title, description, icon]) => <FinanceCard key={id}>
        <Button title={title} icon={icon} onPress={() => setPage(id)} /><Text>{description}</Text>
      </FinanceCard>)}
      {page === 'stock-admin' && <StockAdministration stock={stock} readSnapshot={readSnapshot} mutate={mutate} />}
      {page === 'database' && <><FinanceCard><Text>{stock.length} piese · {cars.length} mașini · {lots.length} loturi · {sales.length} vânzări</Text></FinanceCard>
        <BackupSettings readSnapshot={readSnapshot} restore={restore} history policy={config.backup[0]} onPolicy={value => setConfig('backup', [value])} /></>}
      {page === 'categories' && <AdminCategories stock={stock} historical={historical} overrides={config.categories}
        save={value => setConfig('categories', value)} mutate={mutate} />}
      {page === 'catalog' && <CatalogPage readSnapshot={readSnapshot} storage={storage} />}
      {page === 'locations' && <AdminLocations stock={stock} cars={cars} mutate={mutate} />}
      {page === 'qr' && <AdminQr stock={stock} mutate={mutate} openPart={openPart} sessions={config.sessions}
        saveSessions={value => setConfig('sessions', value)} />}
      {page === 'forms' && <AdminForms schema={config.forms} overrides={config.categories} onSave={value => setConfig('forms', value)} />}
      {page === 'finance' && <CatalogPage financial readSnapshot={readSnapshot} storage={storage} />}
      {page === 'contacts' && <Contacts sales={sales} expenses={expenses} contacts={config.contacts} save={value => setConfig('contacts', value)} />}
      {page === 'transfer' && <><FinanceCard>
        <SmartInput label="Caută în datele de exportat" value={query} onChangeText={setQuery} />
        {['CSV', 'Excel'].flatMap(format => {
          const scoped = rows => rows.filter(row => fold(Object.values(row).join(' ')).includes(fold(query)));
          const finance = reportFinance({ sales: scoped(sales), donorCars: scoped(cars), lots: scoped(lots), expenses: scoped(expenses) });
          return [
            ['stoc', scoped(stock), fieldsStock], ['vânzări', scoped(sales), fieldsSales],
            ['rapoarte', [{ earnings: finance.earnings.amount, investment: finance.investment.amount,
              overhead: finance.overhead.amount, result: finance.missing ? null : finance.result, missing: finance.missing }],
              [['earnings', 'Încasări RON'], ['investment', 'Investiții RON'], ['overhead', 'Cheltuieli generale RON'], ['result', 'Rezultat RON'], ['missing', 'Valori lipsă']]],
          ].map(([name, rows, cols]) => <Button key={name + format} title={`Exportă ${name} ${format}`}
            onPress={() => exportRows(rows, cols, name, format === 'Excel')} />);
        })}
      </FinanceCard><StockImport categories={config.categories} readSnapshot={readSnapshot} mutate={mutate} /><BackupSettings readSnapshot={readSnapshot} restore={restore} /></>}
      {page === 'security' && <SecuritySettings control={deviceLock} />}
      {page === 'space' && <StorageInfo readSnapshot={readSnapshot} />}
      {page === 'about' && <FinanceCard>
        <Text>KOW AUTO PARTS · {Constants.expoConfig?.version || 'Versiune indisponibilă'}</Text>
        <Text>Build · {Constants.nativeBuildVersion || 'Indisponibil'}</Text>
        <Button title="Export diagnostic" onPress={() => Alert.alert('Distribui diagnosticul?', 'Fișierul conține numai versiunea și numărul înregistrărilor.', [
          { text: 'Renunță', style: 'cancel' }, { text: 'Distribuie', onPress: () => exportRows([{ version: Constants.expoConfig?.version, parts: stock.length, sales: sales.length }],
            [['version'], ['parts'], ['sales']], 'diagnostic') },
        ])} />
      </FinanceCard>}
    </PageScroll>
  </>;
}
