import React from 'react';
import { Image, StyleSheet } from 'react-native';
import { Pressable, Text, View } from './Chrome';
import { frontSlots } from '../config/frontAssembly';

const art = {
  hood: [require('../assets/assemblies/front/hood.png'), require('../assets/assemblies/front/hood_outline.png')],
  fender_left: [require('../assets/assemblies/front/fender_left.png'), require('../assets/assemblies/front/fender_left_outline.png')],
  fender_right: [require('../assets/assemblies/front/fender_right.png'), require('../assets/assemblies/front/fender_right_outline.png')],
  radiator_support: [require('../assets/assemblies/front/radiator_support.png'), require('../assets/assemblies/front/radiator_support_outline.png')],
  headlight_left: [require('../assets/assemblies/front/headlight_left.png'), require('../assets/assemblies/front/headlight_left_outline.png')],
  headlight_right: [require('../assets/assemblies/front/headlight_right.png'), require('../assets/assemblies/front/headlight_right_outline.png')],
  grille: [require('../assets/assemblies/front/grille.png'), require('../assets/assemblies/front/grille_outline.png')],
  bumper: [require('../assets/assemblies/front/bumper.png'), require('../assets/assemblies/front/bumper_outline.png')],
  wheel_liner_left: [require('../assets/assemblies/front/wheel_liner_left.png'), require('../assets/assemblies/front/wheel_liner_left_outline.png')],
  wheel_liner_right: [require('../assets/assemblies/front/wheel_liner_right.png'), require('../assets/assemblies/front/wheel_liner_right_outline.png')],
  undertray: [require('../assets/assemblies/front/undertray.png'), require('../assets/assemblies/front/undertray_outline.png')],
};
const colors = { missing: '#9CA3AF', sold: '#F04452', available: '#2AC064' };

export default function FrontAssemblyView({ items = [], onSlot }) {
  return <View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8 }}>
      <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>DREAPTA</Text>
      <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>STÂNGA</Text>
    </View>
    <View style={{ width: '100%', aspectRatio: 0.9, position: 'relative' }}>
    {frontSlots.map(slot => {
      const inventory = items.filter(item => item.assemblySlot === slot.id);
      const part = inventory.find(item => Number(item.quantity ?? 1) > 0) || inventory[0];
      const state = !part ? 'missing' : Number(part.quantity ?? 1) > 0 ? 'available' : 'sold';
      return <Pressable key={slot.id} accessibilityRole="button" accessibilityLabel={slot.name}
        accessibilityHint={{ missing: 'Lipsește', available: 'Disponibilă', sold: 'Vândută' }[state]}
        hitSlop={2} onPress={() => onSlot(slot, part)} style={{ position: 'absolute', left: slot.x + '%', top: slot.y + '%', width: slot.w + '%', height: slot.h + '%' }}>
        <Image source={art[slot.id][1]} resizeMode="contain" style={[styles.image, { tintColor: colors[state] }]} />
        <Image source={art[slot.id][0]} resizeMode="contain" style={styles.image} />
      </Pressable>;
    })}
    </View>
  </View>;
}

const styles = StyleSheet.create({ image: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' } });
