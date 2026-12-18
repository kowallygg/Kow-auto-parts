import ActionTile from './ActionTile';
import { Button, IconButton, Pressable, Text, View } from './Chrome';
import { theme } from '../config/theme';
import React, { useState } from 'react';
import { Alert, Image, Modal, ScrollView, StyleSheet } from 'react-native';
import { collectPhotos } from '../services/photos';

export function PhotoGallery({ photos = [], onRemove, onPress }) {
  const [zoom, setZoom] = useState(null);
  return <>
    <ScrollView horizontal keyboardShouldPersistTaps="handled">
      {photos.map((uri, index) => <View key={`${uri}-${index}`}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Fotografia ${index + 1}`} onPress={() => onPress ? onPress(uri) : setZoom(uri)}>
          <Image source={{ uri }} style={styles.thumb} />
        </Pressable>
        {onRemove && <Pressable accessibilityRole="button" accessibilityLabel={`Elimină fotografia ${index + 1}`}
          hitSlop={8} style={styles.remove} onPress={() => onRemove(index)}><Text style={styles.removeText}>×</Text></Pressable>}
      </View>)}
    </ScrollView>
    <Modal visible={!!zoom} onRequestClose={() => setZoom(null)}>
      <View style={styles.modal}>
        <Button title="Închide" onPress={() => setZoom(null)} />
        {!!zoom && <Image source={{ uri: zoom }} style={{ flex: 1 }} resizeMode="contain" />}
      </View>
    </Modal>
  </>;
}

export default function PhotoManager({ photos = [], onChange, parentPhotos = [], onRemoveItem, onAddItem, addLabel, qrActions, association = false }) {
  const [selection, setSelection] = useState(null);
  const [busy, setBusy] = useState(false);
  const add = async camera => {
    if (busy) return;
    setBusy(true);
    try {
      const files = await collectPhotos(camera);
      if (files.length) onChange([...photos, ...files]);
    } finally { setBusy(false); }
  };
  const associate = () => setSelection(photos.filter(uri => parentPhotos.includes(uri)));
  const removeItem = () => Alert.alert('Elimini exemplarul?', 'Exemplarul va fi scos din formular.', [
    { text: 'Renunță', style: 'cancel' }, { text: 'Elimină', style: 'destructive', onPress: onRemoveItem },
  ]);
  return <View style={styles.section}>
    {!!photos.length && <PhotoGallery photos={photos} onRemove={index => onChange(photos.filter((_, i) => i !== index))} />}
    <View style={{ flexDirection: 'row', gap: 3 }}>
      <ActionTile label="Cameră" icon="camera" disabled={busy} onPress={() => add(true)} />
      <ActionTile label="Galerie" icon="gallery" disabled={busy} onPress={() => add(false)} />
      {qrActions && <>
        <ActionTile label="Scanează cu camera" caption="Scanează QR" icon="scan" onPress={qrActions.scan} />
        <ActionTile label="Citește din galerie" caption="QR din galerie" icon="scan" overlay="up" onPress={qrActions.gallery} />
      </>}
      {(association || onRemoveItem || parentPhotos.length > 0) && <ActionTile label="Asociază fotografii" caption="Asociază poze"
        icon="attach" disabled={!parentPhotos.length} onPress={associate} />}
      {onRemoveItem && <ActionTile label="Elimină exemplarul" caption="Șterge" icon="trash" color={theme.danger} onPress={removeItem} />}
      {onAddItem && <ActionTile label={addLabel} caption="Exemplar" icon="add" color={theme.success} onPress={onAddItem} />}
    </View>
    <Modal visible={selection !== null} onRequestClose={() => setSelection(null)}>
      <ScrollView contentContainerStyle={styles.modal}>
        <Button title="Anulează" onPress={() => setSelection(null)} />
        <View style={styles.row}>
          {parentPhotos.map(uri => {
            const checked = selection?.includes(uri);
            return <Pressable key={uri} accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => setSelection(current => checked ? current.filter(item => item !== uri) : [...current, uri])}>
              <Image source={{ uri }} style={[styles.thumb, { borderWidth: checked ? 3 : 0, borderColor: '#15803d' }]} />
              <Text>{checked ? 'Selectată' : 'Selectează'}</Text>
            </Pressable>;
          })}
        </View>
        <Button title="Confirmă selecția" onPress={() => {
          onChange([...photos.filter(uri => !parentPhotos.includes(uri) || selection.includes(uri)), ...parentPhotos.filter(uri => selection.includes(uri) && !photos.includes(uri))]);
          setSelection(null);
        }} />
      </ScrollView>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  remove: { position: 'absolute', top: 5, right: 5, width: 25, height: 25, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: theme.surface },
  removeText: { color: '#b91c1c', fontSize: 21, lineHeight: 23, fontWeight: '700' },
  thumb: { width: 92, height: 75, margin: 4, borderRadius: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  section: { gap: 6, paddingVertical: 6 },
  modal: { flexGrow: 1, padding: 18, backgroundColor: theme.surface },
});
