import React from 'react';
import { IconButton, Pressable, Text, View } from './Chrome';
import { FormCard } from './SpecialFormFields';
import SmartInput from './SmartInput';
import LocationFields from './LocationFields';
import Icon from './Icon';
import { comparableDifference, priceTotals, totalsText, readPrice } from '../domain/priceTotals';
import QrInput from './QrInput';
import { canonicalQr, sameQr } from '../domain/qr';
import { Alert } from 'react-native';
import { theme } from '../config/theme';
import { compactPartLocation, formatPartLocation } from '../domain/partLocation';

const inline = { flexDirection: 'row', alignItems: 'center', gap: 5 };
const currencyOptions = [['RON', 'lei'], ['EUR', '€']];

function PriceField({ label, item, onPrice, onCurrency }) {
  const currency = readPrice(item.price, item.currency)?.currency || item.currency || 'RON';
  return <View style={inline}>
    <View style={{ flex: 1 }}>
      <SmartInput label={label} value={String(item.price ?? '').replace(/\s*(RON|EUR|GBP)$/i, '')}
        onChangeText={value => onPrice(value, currency)} keyboardType="decimal-pad" />
    </View>
    {currency === 'GBP' && <Text style={{ color: theme.mutedInk }}>GBP</Text>}
    {currencyOptions.map(([code, title]) => <Pressable key={code} accessibilityRole="button" accessibilityLabel={title}
      accessibilityState={{ selected: code === currency }} onPress={() => onCurrency(code)}
      style={{ minWidth: 37, minHeight: 42, borderRadius: 9, borderWidth: 1,
        backgroundColor: code === currency ? theme.black : theme.surface,
        borderColor: code === currency ? theme.black : theme.border, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ color: code === currency ? theme.inverse : theme.ink }}>{title}</Text>
    </Pressable>)}
  </View>;
}

export default function AssemblyCommercialFields({ editor, cars, sharedLocation = false }) {
  const [expanded, setExpanded] = React.useState(null);
  const items = editor.items.filter(item => Number(item.quantity ?? 1) > 0);
  const totals = priceTotals(items);
  const difference = comparableDifference(editor.parent, totals);
  return <FormCard title="Prețuri, QR și locații">
    <Text>Total prețuri individuale: {totalsText(totals.totals)}</Text>
    {totals.missing > 0 && <Text>Prețuri necompletate: {totals.missing}</Text>}
    <PriceField label="Preț ansamblu" item={editor.parent}
      onPrice={editor.changePackagePrice} onCurrency={editor.changePackageCurrency} />
    {difference !== null && <Text>Diferență pachet − total: {difference.toFixed(2)} {readPrice(editor.parent.price, editor.parent.currency)?.currency}</Text>}
    {items.map(item => {
      const priced = readPrice(item.price, item.currency);
      const transfer = patch => editor.patchCommercial(item, patch);
      const changeLocation = patch => transfer({ ...patch, location: formatPartLocation({ ...item, ...patch }) });
      const open = expanded === item.id;
      const price = priced ? priced.amount + ' ' + priced.currency : 'Preț necompletat';
      return <View key={item.id} style={{ borderWidth: 1, borderColor: theme.border, borderRadius: 11, paddingHorizontal: 7, marginVertical: 2 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${item.partName} · ${price} · ${compactPartLocation(item)}`}
          accessibilityState={{ expanded: open }} onPress={() => setExpanded(open ? null : item.id)}
          style={{ ...inline, minHeight: 44, paddingVertical: 4 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700' }}>{item.partName} · {price}</Text>
            <Text style={{ color: theme.mutedInk }}>{compactPartLocation(item)}</Text>
          </View>
          <Icon name={open ? 'check' : 'chevron'} size={16} />
        </Pressable>
        {open && <View style={{ paddingBottom: 5 }}>
          <PriceField label="Preț individual" item={item} onPrice={(price, currency) => transfer({ price, currency })}
            onCurrency={currency => transfer({ currency })} />
          <View style={inline}>
            <View style={{ flex: 1 }}>
              <QrInput label="QR individual" value={item.qrCode || ''}
                onChangeText={value => transfer({ qrCode: value })}
                onConfirm={value => {
                  const parsed = value && (sameQr(value, item.qrCode) && !canonicalQr(value) && editor.stock.some(row => row.id === item.id && row.qrCode === value) ? value : canonicalQr(value));
                  if (value && !parsed || parsed && [...editor.stock, ...editor.items].some(row =>
                    row.id !== item.id && row.qrCode && sameQr(row.qrCode, parsed)) || parsed && editor.parent.qrCode && sameQr(editor.parent.qrCode, parsed)) {
                    Alert.alert('QR invalid sau duplicat', 'Verifică formatul și eticheta componentei.');
                    return false;
                  }
                  transfer({ qrCode: parsed || '' });
                  return true;
                }} />
            </View>
            <IconButton label="Scanează QR individual" icon="scan" onPress={() => editor.setDialog({ mode: 'commercial-qr', part: item })} />
          </View>
          {!sharedLocation && <LocationFields value={item} onChange={changeLocation} stock={editor.stock} cars={cars} />}
        </View>}
      </View>;
    })}
  </FormCard>;
}
