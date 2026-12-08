export const lightMakers = ['HELLA', 'Valeo', 'Bosch', 'Automotive Lighting (AL)', 'Magneti Marelli', 'ZKW', 'DEPO', 'TYC'];
export const lightFields = (kind, makers, types) => [
  { name: `Producător ${kind}`, catalog: true, options: makers },
  { name: `Tip ${kind}`, catalog: true, options: types },
];
