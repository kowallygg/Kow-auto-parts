import React, { useState } from 'react';
import { Alert, Button, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { componentLabel, unitsOf } from '../domain/inventory';
import { makeListing } from '../domain/listing';
import { canShareMultiple, shareListing, sharePhoto } from '../services/share';
import { PhotoGallery } from './PhotoManager';

export default function ShareManager({ part, donor, onClose }) {
  const [selected, setSelected] = useState([]);
  const options = unitsOf(part).flatMap(unit => unit.components.map(item => ({ key: `${unit.id}/${item.id}`, item, unit: unit.label })));
  const listing = makeListing(part, donor, options.filter(option => selected.includes(option.key)).map(option => option.item));
  const run = async action => {
    try { await action(); }
    catch (error) { Alert.alert('Partajarea nu a pornit', error.message); }
  };
  return <Modal animationType="slide" onRequestClose={onClose}>
    <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 44, gap: 10, flexGrow: 1, backgroundColor: '#fff' }}>
      <Button title="Închide" onPress={onClose} />
      <Text style={{ fontSize: 19, fontWeight: '700' }}>Previzualizare WhatsApp</Text>
      <Button title="Anunț complet" onPress={() => setSelected([])} />
      {options.map(({ key, item, unit }) => {
        const checked = selected.includes(key);
        return <Pressable key={key} accessibilityRole="checkbox" accessibilityState={{ checked }}
          style={{ padding: 10, backgroundColor: checked ? '#dcfce7' : '#f1f5f9', borderRadius: 8 }}
          onPress={() => setSelected(current => checked ? current.filter(id => id !== key) : [...current, key])}>
          <Text>{componentLabel(item)} · {unit}</Text>
        </Pressable>;
      })}
      <Text selectable>{listing.message}</Text>
      <PhotoGallery photos={listing.photos} />
      <Button title={listing.photos.length && canShareMultiple() ? 'Partajează · alege WhatsApp' : 'Deschide textul în WhatsApp'}
        onPress={() => run(() => shareListing(listing))} />
      {listing.photos.length > 0 && <>
        {canShareMultiple() ? <>
          <Text>Dacă WhatsApp preia doar fotografiile, trimite textul separat.</Text>
          <Button title="Trimite doar textul" onPress={() => run(() => shareListing({ ...listing, photos: [] }))} />
        </> : <Text>În Expo Go poți partaja fotografiile separat.</Text>}
        {listing.photos.map((uri, index) => <Button key={uri} title={`Partajează fotografia ${index + 1}`} onPress={() => run(() => sharePhoto(uri))} />)}
      </>}
    </ScrollView>
  </Modal>;
}
