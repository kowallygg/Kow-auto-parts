import React from 'react';
import Svg, { Path } from 'react-native-svg';

const paths = {
  up: 'M12 19V5m-6 6 6-6 6 6',
  warehouse: 'M3 21V8l9-5 9 5v13M7 21V10h10v11M7 14h10m-10 4h10',
  'car-front': 'M5 17v3m14-3v3M4 17v-6l3-6h10l3 6v6H4zm0-6h16M7 14h2m6 0h2',
  'map-pin': 'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13zm0-10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  fence: 'M5 21V5l2-2 2 2v16m6 0V5l2-2 2 2v16M2 9h20M2 16h20',
  'upper-panel': 'M3 13V5h18v8H3zm6-4 3-3 3 3',
  'lower-panel': 'M3 11v8h18v-8H3zm6 4 3 3 3-3',
  sun: 'M12 3v2m0 14v2M3 12h2m14 0h2M6 6l1 1m10 10 1 1M6 18l1-1M17 7l1-1m-2 5a4 4 0 1 0-8 0 4 4 0 0 0 8 0Z',
  edit: 'M4 20l5-1L20 8l-4-4L5 15zM13 7l4 4',
  close: 'M6 6l12 12M18 6 6 18',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3zm9 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
  gallery: 'M3 4h18v16H3zm2 12 4-4 3 3 4-5 5 5M8 9h1',
  attach: 'M8 13l6-6a2 2 0 0 1 3 3l-7 7a4 4 0 0 1-6-6l8-8a5 5 0 0 1 7 7l-6 6',

  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 8a8 7 0 0 1 16 0z',
  phone: 'M4 3l4 1 2 5-2 2c1 2 3 4 5 5l2-2 5 2 1 4c-8 5-22-9-17-17Z',
  pin: 'M12 22S4 13 4 9a8 8 0 0 1 16 0c0 4-8 13-8 13zm0-10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  calendar: 'M4 6h16v15H4zM4 10h16M8 3v5m8-5v5M8 14h2m4 0h2m-8 3h2',
  barcode: 'M4 4v16m3-16v16m3-16v16m5-16v16m2-16v16m3-16v16',
  engine: 'M5 8h4l2-3h4l2 3h3v10h-9l-3-3H5zm-3 1v6m0-3h3m8-7V2',
  search: 'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm5-2 6 6',
  filter: 'M3 4h18l-7 8v7l-4 2v-9z',
  sort: 'M8 4v16m-4-4 4 4 4-4m4 4V4m-4 4 4-4 4 4',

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
