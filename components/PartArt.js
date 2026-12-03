import React from 'react';
import { Image, Text, View } from 'react-native';
import { partAssets } from '../config/partAssets';

export default function PartArt({ id }) {
  const item = partAssets[id];
  return item ? <Image source={item.source} resizeMode="contain" style={{ width: 76, height: 48 }} /> :
    <View style={{ minHeight: 34, justifyContent: 'center' }}>
      <Text style={{ color: '#475569', fontSize: 11 }}>Imagine indisponibilă</Text>
    </View>;
}
