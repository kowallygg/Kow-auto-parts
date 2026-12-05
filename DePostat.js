import { Button, Pressable, Text, View } from './components/Chrome';
import { theme } from './config/theme';
import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { PhotoGallery } from './components/PhotoManager';

export default function DePostat({ drafts, goBack, onOpen }) {
  return <ScrollView contentContainerStyle={styles.content}>
    <Text style={styles.title}>De postat ({drafts.length})</Text>
    {!drafts.length && <Text>Nu există ciorne de publicat.</Text>}
    {drafts.map(item => <View key={item.id} style={styles.card}>
      <Pressable accessibilityRole="button" onPress={() => onOpen(item)}>
        <Text style={styles.name}>{item.partName}</Text>
        <Text>{[item.carMake, item.carModel, item.oemCode].filter(Boolean).join(' · ')}</Text>
        <Text>QR părinte: {item.parentQr}</Text>
        <Text>{[item.location, item.lotName, item.donorCarName].filter(Boolean).join(' · ')}</Text>
      </Pressable>
      <PhotoGallery photos={item.photos} />
      <Button title="Editează ciorna" onPress={() => onOpen(item)} />
    </View>)}
  </ScrollView>;
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingTop: 8, backgroundColor: theme.background, flexGrow: 1, gap: 10 },
  title: { fontSize: 24, fontWeight: '700', color: theme.text },
  name: { fontSize: 17, fontWeight: '700', color: theme.text },
  card: { padding: 12, borderWidth: 1, borderColor: theme.border, borderRadius: 10, gap: 6 },
});
