// Named equipment with a position fixed by its definition.
export const accessoryPositions = {
  'Radar lateral stânga': 'Stânga', 'Radar lateral dreapta': 'Dreapta',
  'Cameră laterală stânga': 'Stânga', 'Cameră laterală dreapta': 'Dreapta',
  'Catadioptru stânga': 'Stânga', 'Catadioptru dreapta': 'Dreapta',
  'Suport lateral stânga': 'Stânga', 'Suport lateral dreapta': 'Dreapta',
  'Balama stânga': 'Stânga', 'Balama dreapta': 'Dreapta',
  'Stop stânga': 'Stânga', 'Stop dreapta': 'Dreapta',
  'Grilă laterală stânga': 'Stânga', 'Grilă laterală dreapta': 'Dreapta',
  'Grilă proiector stânga': 'Stânga', 'Grilă proiector dreapta': 'Dreapta',
  'Colțar stânga': 'Stânga', 'Colțar dreapta': 'Dreapta',
  'Balama superioară': 'Sus', 'Balama inferioară': 'Jos', 'Spoiler inferior': 'Jos',
  'Scut inferior bară': 'Jos', 'Scut inferior bară spate': 'Spate jos',
  'Grilă centrală inferioară': 'Centru jos',
  'Stop central frână': 'Centru', 'Suport central': 'Centru', Central: 'Centru',
  'Spre față': 'Față', 'Spre spate': 'Spate',
  'Cameră frontală 360°': 'Față', 'Lip bară față': 'Față',
  'Radar trafic transversal spate': 'Spate', 'Senzori avertizare coliziune spate': 'Spate',
  'Cameră 360° spate': 'Spate', 'Difuzor bară spate': 'Spate',
  'Bandou bară spate': 'Spate', 'Armătură bară spate': 'Spate',
  'Ornament interior hayon': 'Interior', 'Buton închidere interior': 'Interior',
  'Mâner deschidere exterior': 'Exterior', 'Buton deschidere exterior': 'Exterior',
  'Mâner exterior': 'Exterior', 'Ornament exterior geam': 'Exterior',
  'Ornament interior geam': 'Interior', 'Bandou exterior': 'Exterior',
};
export const presetPosition = (name, formId) => !editableAccessoryPosition(formId, name) && Object.hasOwn(accessoryPositions, name) ? accessoryPositions[name] : '';

const editableByForm = {
  bara_fata: ['Proiectoare ceață', 'Lumini de zi DRL', 'Lumini de zi LED', 'Lumini pentru viraje', 'Semnalizatoare',
    'Lumini de poziție', 'Side Marker', 'Catadioptri', 'Spălătoare faruri', 'Capace spălătoare faruri', 'Suporturi spălătoare',
    'Suport lateral bară', 'Ghidaje aer laterale'],
  bara_spate: ['Ornament evacuare', 'Bandou bară spate', 'Ornament cromat', 'Scut inferior', 'Scut inferior bară spate', 'Ghidaje laterale'],
  aripa_fata: ['Suport', 'Ornament cromat', 'Conductă de aer'],
  carenaj: ['Conductă răcire frâne'],
  capota: ['Duze spălare parbriz', 'Amortizor capotă'],
  portbagaj: ['Amortizor hayon', 'Amortizor electric hayon', 'Duză spălare lunetă', 'Iluminare număr înmatriculare'],
  usa: ['Difuzor normal', 'Difuzor bass', 'Difuzor medii', 'Tweeter'],
};

export const editableAccessoryPosition = (formId, name) => !!editableByForm[formId]?.includes(name);
