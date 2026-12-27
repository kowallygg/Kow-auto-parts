import QuantityStep from '../components/QuantityStep';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import { Button, IconButton, Text, View } from '../components/Chrome';
import { CodeList } from '../components/ComponentForm';
import CompatibilityFields from '../components/CompatibilityFields';
import { EngineCodeFields } from '../components/EngineIdentificationFields';
import FieldPair from '../components/FieldPair';
import LocationFields from '../components/LocationFields';
import PhotoManager from '../components/PhotoManager';
import QrInput from '../components/QrInput';
import SmartInput from '../components/SmartInput';
import YearSelect from '../components/YearSelect';
import { canonicalQr, sameQr } from '../domain/qr';
import { matchesLegacyQr } from '../domain/inventory';
import { readPrice } from '../domain/priceTotals';
import { formatPartLocation } from '../domain/partLocation';
import { readQrFromGallery } from '../services/qrGallery';
import { theme } from '../config/theme';

export default function EngineInlinePart({ item, editor, cars, onConfirm, sharedLocation, children }) {
  const [compatibility, setCompatibility] = useState(false);
  const patch = values => editor.patchCommercial(item, values);
  const existing = editor.stock.find(row => row.id === item.id);
  const confirmQr = (raw, persist = true) => {
    if (existing?.qrCode && raw === existing.qrCode) return true;
    const qrCode = raw ? canonicalQr(raw) : '';
    if (raw && (Number(item.quantity) > 1 || !qrCode ||
      editor.qrReserved?.some(row => sameQr(row.qrCode, qrCode)) || matchesLegacyQr(editor.legacyQr || [], qrCode) ||
      editor.pendingQr?.some(row => row.id !== item.id && sameQr(row.qrCode, qrCode)) ||
      [editor.parent, ...editor.items, ...editor.stock].some(row =>
      row.id !== item.id && row.qrCode && sameQr(row.qrCode, qrCode)))) {
      Alert.alert('QR invalid sau duplicat', 'Alege un cod QR disponibil.');
      return false;
    }
    if (persist) patch({ qrCode });
    return true;
  };
  const sourceCode = item.engineCode || editor.parent.engineCode || '';
  const confirm = () => {
    if (item.qrCode !== (existing?.qrCode || '') && !confirmQr(item.qrCode, false)) return;
    if (String(item.price ?? '').trim() && !readPrice(item.price, item.currency)) {
      Alert.alert('Preț invalid', 'Introdu o valoare numerică.');
      return;
    }
    if (!Number.isSafeInteger(Number(item.quantity ?? 1)) || Number(item.quantity ?? 1) < 1 || Number(item.quantity ?? 1) > 999) {
      Alert.alert('Cantitate invalidă', 'Introdu o cantitate între 1 și 999.');
      return;
    }
    patch({ inlineConfirmed: true, inlineEdited: false });
    onConfirm();
  };
  return <View style={{ gap: 5 }}>
    {!!sourceCode && <Text style={{ color: theme.success }}>Original · {sourceCode}</Text>}
    <FieldPair>
      <CodeList label="Cod OEM" values={item.oemCodes || (item.oemCode ? [item.oemCode] : [])}
        onChange={oemCodes => patch({ oemCodes, oemCode: oemCodes.filter(Boolean).join(', ') })} />
      <CodeList label="Cod producător" values={item.producerCodes || (item.producerCode ? [item.producerCode] : [])}
        onChange={producerCodes => patch({ producerCodes, producerCode: producerCodes.filter(Boolean).join(', ') })} />
    </FieldPair>
    <View style={{ flexDirection: 'row', gap: 4 }}>
      <QrInput label="Cod QR componentă" value={item.qrCode || ''} onChangeText={qrCode => patch({ qrCode })} onConfirm={confirmQr} />
      <IconButton label="Scanează QR componentă" icon="scan" onPress={() => editor.setDialog({ mode: 'commercial-qr', part: item, onScan: confirmQr })} />
    </View>
    <PhotoManager association photos={item.photos} parentPhotos={editor.parent.photos} onChange={photos => patch({ photos })}
      qrActions={{ scan: () => editor.setDialog({ mode: 'commercial-qr', part: item, onScan: confirmQr }),
        gallery: async () => { const code = await readQrFromGallery(); if (code) confirmQr(code); } }} />
    {children}
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      <View style={{ flex: 1, minWidth: 0 }}><SmartInput label="Preț individual" placeholder="Preț"
        keyboardType="decimal-pad" value={String(item.price ?? '').replace(/\s*(RON|EUR|GBP)$/i, '')}
        onChangeText={price => patch({ price, currency: item.currency || readPrice(item.price)?.currency || 'RON' })} /></View>
      {[['RON', 'Lei'], ['EUR', '€']].map(([currency, title]) => <Button key={currency} compact title={title}
        color={(item.currency || readPrice(item.price)?.currency || 'RON') === currency ? theme.black : undefined}
        onPress={() => patch({ currency })} />)}
      {!existing && item.inlineBatch && !item.qrCode && !item.ensemble ?
        <QuantityStep compact label="Cantitate exemplare identice" value={item.quantity ?? 1} max={999}
          onChange={quantity => patch({ quantity })} /> : <Text>{item.quantity ?? 1} buc.</Text>}
    </View>
    {!sharedLocation && <LocationFields value={item} stock={editor.stock} cars={cars}
      onChange={values => patch({ ...values, location: formatPartLocation({ ...item, ...values }) })} />}
    <SmartInput label="Observații componentă" value={item.observations || ''} onChangeText={observations => patch({ observations })} />
    <Button title="Compatibilități proprii" onPress={() => setCompatibility(current => !current)} />
    {compatibility && <>
      {!!editor.engineOwner && <Text>Valorile motorului se păstrează automat. Poți adăuga compatibilități specifice anexei.</Text>}
      <Text>{[item.carMake, item.carModel, item.year, item.engine, item.fuelType, item.displacementCc && item.displacementCc + ' cm³',
        item.power, item.km && item.km + ' km'].filter(Boolean).join(' · ')}</Text>
      <EngineCodeFields inheritedCodes={editor.engineOwner?.compatibleEngineCodes} data={{ ...item, engineCode: sourceCode }} onChange={values => {
        if (values.compatibleEngineCodes) patch(values);
      }} original={false} />
      <YearSelect label="Ani compatibili" multiple value={item.compatibleYears} onChange={compatibleYears => patch({ compatibleYears })} />
      <CompatibilityFields values={item.compatibilities} onChange={compatibilities => patch({ compatibilities })} />
    </>}
    <Button title="Confirmă detaliile" color={theme.success} onPress={confirm} />
  </View>;
}
