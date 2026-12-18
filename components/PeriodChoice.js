import React, { useState } from 'react';
import { Button, View } from './Chrome';

export default function PeriodChoice({ choices, value, onChange }) {
  const [open, setOpen] = useState(false);
  return <View style={{ gap: 4 }}>
    <Button title={choices.find(([id]) => id === value)?.[1] || 'Toată perioada'} icon="calendar" onPress={() => setOpen(!open)} />
    {open && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
      {choices.map(([id, label]) => <Button key={id} title={label} onPress={() => {
        setOpen(false);
        onChange(id);
      }} />)}
    </View>}
  </View>;
}
