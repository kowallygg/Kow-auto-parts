import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { partAssets } from '../config/partAssets';
import Icon from './Icon';

export default function PartArt({ id, width = 90, height = 66, flush = false }) {
  const item = partAssets[id];
  const fullPanel = id === 'capota' || id === 'usa';
  const [unavailable, setUnavailable] = useState(null);
  return <View style={{ width, height, maxWidth: '100%', padding: fullPanel ? 6 : flush ? 0 : 3, borderRadius: 10, backgroundColor: flush ? 'transparent' : '#D7DCE2', alignItems: 'center', justifyContent: 'center' }}>
    {item && unavailable !== id ? <Image source={item.source} resizeMode="contain" resizeMethod="scale"
      onError={() => setUnavailable(id)} accessibilityIgnoresInvertColors style={{ width: '100%', height: '100%' }} /> :
      <Icon name="box" color="#242A34" size={28} />}
  </View>;
}
