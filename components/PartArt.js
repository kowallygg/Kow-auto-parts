import React from 'react';
import { Image, Text, View } from 'react-native';
import { partAssets } from '../config/partAssets';

export default function PartArt({ id, width = 90, height = 66 }) {
  const item = partAssets[id];
  return item ? <Image source={item.source} resizeMode="contain" accessibilityIgnoresInvertColors style={{ width, height }} /> :
    <View style={{ minHeight: 34, justifyContent: 'center' }}>
      <Text style={{ color: '#475569', fontSize: 11 }}>Imagine indisponibilă</Text>
    </View>;
}
