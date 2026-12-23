import QrInput from './components/QrInput';
import { canonicalQr } from './domain/qr';
import { Highlight, PartSearchMatches } from './components/PartSearchHighlight';
import PageScroll from './components/PageScroll';
import { Button, Text, View } from './components/Chrome';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import HistoryList, { HistoryChoice } from './components/HistoryList';
import SmartInput from './components/SmartInput';
import { PhotoGallery } from './components/PhotoManager';
import { matchesPart } from './partSearch';
import { allPartPhotos, qrOf } from './domain/inventory';
import { expired } from './domain/history';
import { theme } from './config/theme';

export default function ArchiveScreen({ state, goBack, onOpenSale, onRestock, onTrash, initialTab }) {
  const [tab, setTab] = useState(initialTab || 'sales');
  const [query, setQuery] = useState('');
  const [codes, setCodes] = useState({});
  const run = async (item, action) => {
    try {
      const qr = codes[item.id] && canonicalQr(codes[item.id]);
      if (action === 'recover' && codes[item.id] && !qr) throw new Error('Introdu un cod între KOW-1 și KOW-99999999.');
      await onTrash(item.id, action, qr);
    }
    catch (error) { Alert.alert('Acțiunea nu a fost salvată', error.message); }
  };
  const items = tab === 'trash' ? state.trash : state.archivedParts;
  return <PageScroll keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 8, flexGrow: 1, backgroundColor: theme.background }}>
    <Text style={{ fontSize: 24, fontWeight: '800' }}>Arhivă și coș</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {[['sales', 'Vânzări arhivate'], ['parts', 'Piese arhivate'], ['trash', `Coș (${state.trash.length})`]].map(([key, label]) =>
        <HistoryChoice key={key} label={label} checked={tab === key} onPress={() => setTab(key)} />)}
    </View>
    {tab === 'sales' ? <HistoryList sales={state.archivedSales} stock={state.stock} onOpen={onOpenSale} /> : <>
      <SmartInput label="Caută nume, QR sau cod" value={query} onChangeText={setQuery} />
      {items.filter(item => !query.trim() || matchesPart(item.part, query)).map(item => {
        const red = item.kind === 'defect' || (tab === 'trash' && expired(item.date));
        return <View key={item.id} style={{ gap: 6, padding: 11, backgroundColor: red ? theme.dangerSurface : theme.surface, borderRadius: 10 }}>
          <Text style={{ fontWeight: '800', color: red ? theme.danger : theme.text }}><Highlight value={item.part.partName} query={query} /></Text>
          <Text><Highlight value={qrOf(item.part)} query={query} compact /> · {item.date?.slice(0, 10)} {red ? tab === 'trash' ? '· Expirat' : '· Defectă' : ''}</Text>
          {!!item.part.defectDetails && <Text>{item.part.defectDetails}</Text>}
          {!!query.trim() && <PartSearchMatches part={item.part} query={query} shown={[
            { label: 'Denumire piesă', value: item.part.partName }, { label: 'Cod QR', value: qrOf(item.part) },
          ]} />}
          <PhotoGallery photos={allPartPhotos(item.part)} />
          {tab === 'trash' ? <>
            <QrInput label="QR nou, dacă e necesar" value={codes[item.id] || ''} onChangeText={value => setCodes(current => ({ ...current, [item.id]: value }))} />
            <Button title="Recuperează" color={theme.success} onPress={() => run(item, 'recover')} />
            <Button title="Arhivează" color={theme.anthracite} onPress={() => run(item, 'archive')} />
            <Button title="Șterge definitiv" color={theme.danger} onPress={() => Alert.alert('Ștergere definitivă', item.part.partName, [
              { text: 'Renunță', style: 'cancel' }, { text: 'Șterge', style: 'destructive', onPress: () => run(item, 'delete') },
            ])} />
          </> : <Button title="Adaugă din nou în stoc" color={theme.success} onPress={() => onRestock(item.part)} />}
        </View>;
      })}
    </>}
  </PageScroll>;
}
