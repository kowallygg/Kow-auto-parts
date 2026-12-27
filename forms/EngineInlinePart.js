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
import { readPrice } from '../domain/priceTotals';
import { formatPartLocation } from '../domain/partLocation';
import { engineIdentification } from '../domain/engineIdentification';
import { readQrFromGallery } from '../services/qrGallery';
import { theme } from '../config/theme';

export default function EngineInlinePart({ item, editor, cars, onConfirm, sharedLocation, children }) {
  const [compatibility, setCompatibility] = useState(false);
  const patch = values => editor.patchCommercial(item, values);
  const confirmQr = raw => {
    const qrCode = raw ? canonicalQr(raw) : '';
    if (raw && (Number(item.quantity) > 1 || !qrCode || [editor.parent, ...editor.items, ...editor.stock].some(row =>
      row.id !== item.id && row.qrCode && sameQr(row.qrCode, qrCode)))) {
      Alert.alert('QR invalid sau duplicat', 'Alege un cod QR disponibil.');
      return false;
    }
    patch({ qrCode });
    return true;
  };
  const existing = editor.stock.find(row => row.id === item.id);
  const sourceCode = item.engineCode || editor.parent.engineCode || '';
  const confirm = () => {
    if (item.qrCode !== (existing?.qrCode || '') && !confirmQr(item.qrCode)) return;
    if (String(item.price ?? '').trim() && !readPrice(item.price, item.currency)) {
      Alert.alert('Preț invalid', 'Introdu o valoare numerică.');
      return;
    }
    onConfirm();
  };
  return <View style={{ gap: 5 }}>
    {!!sourceCode && <Text>Cod motor de proveniență · {sourceCode}</Text>}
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
    <FieldPair>
      <SmartInput label="Preț individual" keyboardType="decimal-pad" value={String(item.price ?? '').replace(/\s*(RON|EUR|GBP)$/i, '')}
        onChangeText={price => patch({ price, currency: item.currency || readPrice(item.price)?.currency || 'RON' })} />
      <FieldPair>{[['RON', 'Lei'], ['EUR', '€']].map(([currency, title]) => <Button key={currency} compact title={title}
        color={(item.currency || readPrice(item.price)?.currency || 'RON') === currency ? theme.black : undefined}
        onPress={() => patch({ currency })} />)}</FieldPair>
    </FieldPair>
    {!existing && item.inlineBatch && !item.qrCode && !item.ensemble ?
      <QuantityStep label="Cantitate exemplare identice" value={item.quantity ?? 1} max={999}
        onChange={quantity => patch({ quantity })} /> : <Text>Cantitate: {item.quantity ?? 1}</Text>}
    {!sharedLocation && <LocationFields value={item} stock={editor.stock} cars={cars}
      onChange={values => patch({ ...values, location: formatPartLocation({ ...item, ...values }) })} />}
    <SmartInput label="Observații componentă" value={item.observations || ''} onChangeText={observations => patch({ observations })} />
    <Button title="Compatibilități proprii" onPress={() => setCompatibility(current => !current)} />
    {compatibility && <>
      <Button title="Preia codurile compatibile ale motorului" onPress={() => Alert.alert('Compatibilități', 'Confirmi că aceste coduri se aplică anexei?', [
        { text: 'Renunță', style: 'cancel' },
        { text: 'Preia codurile', onPress: () => patch({ compatibleEngineCodes: [...new Set([...(item.compatibleEngineCodes || []),
          ...engineIdentification(editor.parent).compatibleEngineCodes])] }) },
      ])} />
      <EngineCodeFields data={{ ...item, engineCode: sourceCode }} onChange={patch} original={false} />
      <YearSelect label="Ani compatibili" multiple value={item.compatibleYears} onChange={compatibleYears => patch({ compatibleYears })} />
      <CompatibilityFields values={item.compatibilities} onChange={compatibilities => patch({ compatibilities })} />
    </>}
    <Button title="Confirmă detaliile" onPress={confirm} />
  </View>;
}
