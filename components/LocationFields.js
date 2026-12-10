import React from 'react';
import { Button, Pressable, View } from './Chrome';
import Icon from './Icon';
import SmartInput from './SmartInput';
import { shelfFields, shelfLocation } from '../domain/partLocation';
import { theme } from '../config/theme';

const locations = [['Depozit', 'box'], ['Afară', 'sun'], ['Pe mașină', 'car'], ['Altă zonă', 'pin'], ['Curte', 'home']];

export default function LocationFields({ value, onChange, stock = [], cars = [], compact = false }) {
  return <>
    <View style={{ flexDirection: 'row', flexWrap: compact ? 'nowrap' : 'wrap', gap: 5 }}>
      {locations.map(([type, icon]) => {
        const selected = value.locationType === type;
        const select = () => onChange({ locationType: type, shelf: '', column: '', level: '', locationDetails: '', locationCarId: null });
        return compact ? <Pressable key={type} accessibilityRole="button" accessibilityLabel={type}
          accessibilityState={{ selected }} onPress={select}
          style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center',
            borderRadius: 10, borderWidth: 1, borderColor: selected ? theme.success : theme.border }}>
          <Icon name={icon} color={selected ? theme.success : theme.ink} size={19} />
        </Pressable> : <Button key={type} title={type} color={selected ? theme.success : undefined} onPress={select} />;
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
    {value.locationType && !shelfLocation(value.locationType) && <SmartInput label="Detalii locație"
      value={value.locationDetails || ''} onChangeText={locationDetails => onChange({ locationDetails, locationCarId: null })} />}
  </>;
}
