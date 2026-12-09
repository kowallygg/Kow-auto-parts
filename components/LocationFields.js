import React from 'react';
import { Button, View } from './Chrome';
import SmartInput from './SmartInput';
import { shelfFields, shelfLocation } from '../domain/partLocation';
import { theme } from '../config/theme';

export default function LocationFields({ value, onChange, stock = [], cars = [] }) {
  return <>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>
      {['Depozit', 'Afară', 'Pe mașină', 'Altă zonă', 'Curte'].map(type =>
        <Button key={type} title={type} color={value.locationType === type ? theme.success : undefined} onPress={() =>
          onChange({ locationType: type, shelf: '', column: '', level: '', locationDetails: '', locationCarId: null })} />)}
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
    {value.locationType && !shelfLocation(value.locationType) && <SmartInput label="Detalii locație"
      value={value.locationDetails || ''} onChangeText={locationDetails => onChange({ locationDetails, locationCarId: null })} />}
  </>;
}
