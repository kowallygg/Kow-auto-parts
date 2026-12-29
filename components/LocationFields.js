import React from 'react';
import { Button, Pressable, View } from './Chrome';
import ActionTile from './ActionTile';
import SmartInput from './SmartInput';
import { shelfFields, shelfLocation } from '../domain/partLocation';
import { theme } from '../config/theme';

export const locations = [['Depozit', 'warehouse'], ['Afară', 'sun'], ['Pe mașină', 'car-front'], ['Altă zonă', 'map-pin']];

export default function LocationFields({ value, onChange, stock = [], cars = [] }) {
  return <>
    <View style={{ flexDirection: 'row', flexWrap: 'nowrap', gap: 5 }}>
      {locations.map(([type, icon]) => {
        const selected = value.locationType === type;
        const select = () => onChange({ locationType: type, shelf: '', column: '', level: '', locationDetails: '', locationCarId: null });
        return <ActionTile key={type} label={type} icon={icon} selected={selected}
          color={selected ? theme.success : theme.ink} onPress={() => { if (!selected) select(); }} />;
      })}
    </View>
    {shelfLocation(value.locationType) && <View style={{ flexDirection: 'row', gap: 6 }}>
      {shelfFields.map(([key, label]) => <View key={key} style={{ flex: 1 }}>
        <SmartInput label={label} catalog={key} entries={stock.map(item => item[key]).filter(Boolean)}
          value={value[key] || ''} focusLast={key === 'level'} onChangeText={text => onChange({ [key]: text })} />
      </View>)}
    </View>}
    {value.locationType === 'Pe mașină' && cars.map(car => <Button key={car.id}
      title={[car.brand, car.model, car.vin].filter(Boolean).join(' · ')}
      color={value.locationCarId === car.id ? theme.success : undefined}
      onPress={() => onChange({ locationCarId: car.id, locationDetails: [car.brand, car.model, car.vin].filter(Boolean).join(' · ') })} />)}
    {(value.locationType === 'Altă zonă' || shelfLocation(value.locationType) && !!value.locationDetails) && <SmartInput label="Detalii locație"
      value={value.locationDetails || ''} onChangeText={locationDetails => onChange({ locationDetails, locationCarId: null })} />}
  </>;
}
