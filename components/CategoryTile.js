import React from 'react';
import { RubyButton } from './RubyControls';

export default function CategoryTile({ label, art, count, onPress, selected = false, twoColumns = false, omitIcon }) {
  return <RubyButton label={label} art={art} omitIcon={omitIcon} count={count} onPress={onPress} small haptic square
    tone={selected ? 'ruby' : 'silver'} style={twoColumns ? { width: '48%', marginBottom: 8 } : { width: '31%', flexShrink: 0 }} />;
}
