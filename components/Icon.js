import React from 'react';
import Svg, { Path } from 'react-native-svg';

const paths = {
  back: 'M15 4l-8 8 8 8', chevron: 'M9 5l7 7-7 7', check: 'M4 13l5 5L20 6',
  trash: 'M4 6h16M9 6V3h6v3M6 6l1 14h10l1-14M10 10v6m4-6v6',
  report: 'M3 20h18M6 16v-4h3v4m3 0V8h3v8m3 0V4h3v12',
  truck: 'M2 5h12v12H2zm12 4h4l4 4v4h-8M6 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm12 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  add: 'M12 5v14M5 12h14',
  scan: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6m4-3h10',
  box: 'M3 7l9-4 9 4v10l-9 4-9-4V7zm0 0l9 4 9-4m-9 4v10',
  file: 'M6 3h8l4 4v14H6zm8 0v5h4M9 12h6m-6 4h6',
  car: 'M4 16v-5l2-5h12l2 5v5H4zm0-5h16M6 16v3m12-3v3m-11-6h2m6 0h2',
  layers: 'M3 8l9-5 9 5-9 5zm0 4l9 5 9-5M3 16l9 5 9-5',
  sale: 'M3 6h18v12H3zm0 4h18m-14 4h3',
  home: 'M3 11l9-8 9 8v9h-6v-6H9v6H3z',
  settings: 'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-7 0v6',
};
export default function Icon({ name, size = 23, color = '#334155' }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden>
    <Path d={paths[name] || paths.file} fill="none" stroke={color} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>;
}
