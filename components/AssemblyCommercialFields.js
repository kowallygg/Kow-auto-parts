import React from 'react';
import { Button, Text, View } from './Chrome';
import { FormCard } from './SpecialFormFields';
import SmartInput from './SmartInput';
import LocationFields from './LocationFields';
import { comparableDifference, priceTotals, totalsText, readPrice } from '../domain/priceTotals';
import { normalizeQr } from '../domain/inventory';
import { theme } from '../config/theme';
import { formatPartLocation } from '../domain/partLocation';

function CurrencyChoices({ value, onChange }) {
  return <View style={{ flexDirection: 'row', gap: 5 }}>
    {['RON', 'EUR', 'GBP'].map(currency => <Button key={currency} title={currency}
      color={currency === value ? theme.success : undefined} onPress={() => onChange(currency)} />)}
  </View>;
}

export default function AssemblyCommercialFields({ editor, cars }) {
  const [expanded, setExpanded] = React.useState(null);
  const items = editor.items.filter(item => Number(item.quantity ?? 1) > 0);
  const totals = priceTotals(items);
  const difference = comparableDifference(editor.parent, totals);
  return <FormCard title="Prețuri, QR și locații">
    <Text>Total prețuri individuale: {totalsText(totals.totals)}</Text>
    {totals.missing > 0 && <Text>Prețuri necompletate: {totals.missing}</Text>}
    <SmartInput label={`Preț ansamblu (${editor.parent.currency || 'RON'})`}
      value={String(editor.parent.price || '')} onChangeText={editor.changePackagePrice} keyboardType="decimal-pad" />
    <CurrencyChoices value={editor.parent.currency || 'RON'} onChange={editor.changePackageCurrency} />
    {difference !== null && <Text>Diferență pachet − total: {difference.toFixed(2)} {editor.parent.currency || 'RON'}</Text>}
    {items.map(item => {
      const priced = readPrice(item.price, item.currency);
      const currency = priced?.currency || item.currency || 'RON';
      const transfer = patch => editor.patchCommercial(item, patch);
      const changeLocation = patch => transfer({ ...patch, location: formatPartLocation({ ...item, ...patch }) });
      return <FormCard key={item.id}>
        <Button title={`${item.partName} · ${priced ? priced.amount + ' ' + currency : item.price || 'Preț necompletat'} · ${item.location || 'Locație nespecificată'}`}
          onPress={() => setExpanded(current => current === item.id ? null : item.id)} />
        {expanded === item.id && <>
          <SmartInput label="Preț individual" value={String(item.price || '').replace(/\s*(RON|EUR|GBP)$/i, '')}
            keyboardType="decimal-pad" onChangeText={price => transfer({ price, currency })} />
          <CurrencyChoices value={currency} onChange={next => transfer({ currency: next })} />
          <SmartInput label="QR individual" value={item.qrCode || ''} onChangeText={value => transfer({ qrCode: normalizeQr(value) })} autoCapitalize="none" />
          <Button title="Scanează QR individual" onPress={() => editor.setDialog({ mode: 'commercial-qr', part: item })} />
          <LocationFields value={item} onChange={changeLocation} stock={editor.stock} cars={cars} />
        </>}
      </FormCard>;
    })}
  </FormCard>;
}
