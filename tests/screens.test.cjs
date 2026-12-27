const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const babel = require('@babel/core');
const React = require('react');
const { act, create } = require('react-test-renderer');

const root = path.dirname(__dirname);
const screens = [];
function render(element) { const screen = create(element); screens.push(screen); return screen; }
afterEach(async () => { await act(async () => screens.splice(0).forEach(screen => screen.unmount())); });
const native = new Proxy({
  Alert: { alert() {} },
  StyleSheet: { create: styles => styles, flatten: style => Array.isArray(style) ? Object.assign({}, ...style.flat(Infinity).filter(Boolean)) : style },
  Pressable: ({ children, ...props }) => React.createElement('Pressable', props, typeof children === 'function' ? children({ pressed: false }) : children),
  TurboModuleRegistry: { get: () => null },
  StatusBar: 'StatusBar',
  Animated: { View: 'AnimatedView', Value: class {}, spring: () => ({ start() {} }) },
  Vibration: { vibrate() {} },
}, { get: (target, key) => target[key] || key });

function fixture(snapshot) {
  const values = new Map();
  let payload = snapshot ? JSON.stringify(snapshot) : null;
  const copied = [];
  const alerts = [];
  const temporaryPhoto = 'file:///cache/camera.jpg';
  let permission = true;
  let galleryQr;
  let back;
  let dismissKeyboard = () => {};
  const modules = new Map();
  const storage = {
    getItem: async key => values.get(key) ?? null,
    setItem: async (key, value) => { values.set(key, value); },
    getAllKeys: async () => [...values.keys()],
    multiGet: async keys => keys.map(key => [key, values.get(key) ?? null]),
    multiSet: async entries => entries.forEach(([key, value]) => values.set(key, value)),
    multiRemove: async keys => keys.forEach(key => values.delete(key)),
    removeItem: async key => { values.delete(key); },
  };
  const external = {
    react: React,
    'expo-constants': { __esModule: true, default: {} },
    'base64-js': require('base64-js'),
    fflate: require('fflate'),
    '@noble/ciphers/aes': require('@noble/ciphers/aes'),
    '@noble/hashes/sha256': require('@noble/hashes/sha256'),
    '@noble/hashes/pbkdf2': require('@noble/hashes/pbkdf2'),
    'react-native': new Proxy({ Alert: { alert: (...args) => alerts.push(args) },
      Keyboard: { dismiss: () => dismissKeyboard() }, BackHandler: { addEventListener: (_event, handler) => { back = handler; return { remove() {} }; }, exitApp() {} } }, { get: (target, key) => target[key] || native[key] }),
    'react-native-svg': { __esModule: true, default: 'Svg', Path: 'Path', Circle: 'Circle', Rect: 'Rect', Defs: 'Defs', LinearGradient: 'LinearGradient', Stop: 'Stop' },
    '@react-native-async-storage/async-storage': storage,
    'expo-sqlite': {
      openDatabaseAsync: async () => ({
        execAsync: async () => {},
        getFirstAsync: async () => ({ payload }),
        runAsync: async (_query, value) => { payload = value; },
      }),
    },
    'expo-camera': {
      CameraView: 'CameraView',
      Camera: { requestCameraPermissionsAsync: async () => ({ granted: true }),
        scanFromURLAsync: async () => galleryQr ? [{ data: galleryQr }] : [] },
    },
    'expo-image-picker': {
      MediaTypeOptions: { Images: 'Images' },
      requestCameraPermissionsAsync: async () => ({ granted: permission }),
      requestMediaLibraryPermissionsAsync: async () => ({ granted: permission }),
      launchCameraAsync: async () => ({ assets: [{ uri: temporaryPhoto }] }),
      launchImageLibraryAsync: async () => ({ assets: [{ uri: temporaryPhoto }, { uri: 'file:///cache/library.png' }] }),
    },
    'expo-file-system': {
      documentDirectory: 'file:///documents/',
      makeDirectoryAsync: async () => {},
      getInfoAsync: async uri => ({ exists: !uri.includes('missing') }),
      copyAsync: async item => { copied.push(item); },
    },
    'expo-sharing': {},
    'expo-keep-awake': { useKeepAwake() {} },
  };
  function load(filename) {
    if (modules.has(filename)) return modules.get(filename).exports;
    const module = { exports: {} };
    modules.set(filename, module);
    const compiled = babel.transformSync(fs.readFileSync(filename, 'utf8'), {
      filename, configFile: false, babelrc: false,
      plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
    }).code;
    const localRequire = id => {
      if (!id.startsWith('.')) {
        assert.ok(external[id], `Native mock missing for ${id}`);
        return external[id];
      }
      if (/\.(webp|jpg|png)$/.test(id)) return id;
      const target = path.resolve(path.dirname(filename), id);
      return load(target.endsWith('.js') ? target : target + '.js');
    };
    vm.runInThisContext(`(function(require,module,exports) { ${compiled}\n })`, { filename })(localRequire, module, module.exports);
    return module.exports;
  }
  return { load: file => load(path.join(root, file)), values, snapshot: () => JSON.parse(payload),
    copied, alerts, keyboard: callback => { dismissKeyboard = callback; }, back: () => back(), denyPhotos: () => { permission = false; }, galleryQr: value => { galleryQr = value; } };
}

function text(node) {
  return typeof node === 'string' ? node : (node?.children || []).map(text).join('');
}
function press(screen, label, type, occurrence = 0) {
  const visible = node => {
    for (let item = node; item; item = item.parent) if (item.props.accessibilityElementsHidden && item.type === 'View') return false;
    return true;
  };
  const choices = screen.root.findAll(node => visible(node) && typeof node.type === 'string' &&
    (!type || node.type === type || node.type === 'Pressable' && ['TouchableOpacity', 'Button'].includes(type)) && typeof node.props.onPress === 'function' &&
    (node.props.title === label || node.props.accessibilityLabel === label || text(node) === label));
  assert.ok(choices[occurrence], `Control absent: ${label}`);
  return act(async () => { await choices[occurrence].props.onPress(); });
}
async function openBodywork(screen, name) {
  await press(screen, 'Caroserie și exterior', 'Pressable');
  await press(screen, name, 'Pressable');
}

function change(screen, label, value, occurrence = 0) {
  const matches = screen.root.findAllByType('TextInput').filter(node =>
    node.props.accessibilityLabel === label || node.props.placeholder === label);
  assert.ok(matches[occurrence], `Input absent: ${label}`);
  return act(async () => matches[occurrence].props.onChangeText(matches[occurrence].props.keyboardType === 'number-pad' && /^KOW-/.test(value) ? value.slice(4) : value));
}

test('ecranele conectează stocul vechi, editarea defectului, vânzarea și publicarea ciornei', async () => {
  const env = fixture();
  env.values.set('@kow_stock_parts', JSON.stringify([{
    id: 'BARA', qrCode: 'BARA', partName: 'Bară față BMW', price: '120 RON', quantity: 1,
    category: 'caroserie', subcategory: 'bara_fata', subcategoryName: 'Bară față',
    locationType: 'Depozit', shelf: '2', location: 'Raft 2',
    condition: 'Mic defect', defectDetails: 'Vechi',
    photos: ['file:///main.jpg'],
    baraFata: { type: 'completa', carMake: 'BMW', fogLights: { left: { enabled: true, code: 'FOG', photos: ['file:///main.jpg'] } } },
  }]));
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Stoc piese', 'Pressable');
  await press(screen, 'Bară față BMW', 'TouchableOpacity');
  await press(screen, 'Editează', 'Button');
  await change(screen, 'Descriere defect', 'Zgârietură');
  await press(screen, '✓ Salvează piesa în stoc', 'TouchableOpacity');
  assert.equal(env.snapshot().stock[0].defectDetails, 'Zgârietură');

  await press(screen, 'Vinde piesa', 'TouchableOpacity');
  await press(screen, 'Gol', 'Pressable');
  await change(screen, 'Preț vânzare pe bucată (RON)', '91,50');
  await change(screen, 'Client', 'Client Test');
  await change(screen, 'Telefon client', '0700000000');
  await press(screen, 'Confirmă vânzarea', 'Button');
  assert.equal(env.snapshot().stock[0].quantity, 0);
  assert.equal(env.snapshot().sales[0].total, 91.5);
  assert.deepEqual(env.snapshot().drafts[0].photos, ['file:///main.jpg']);
  await press(screen, 'Înapoi', 'Pressable');
  await press(screen, 'De postat (1)', 'Pressable');
  await press(screen, 'Editează ciorna', 'Button');
  await change(screen, 'Introdu codul QR', 'KOW-1001');
  await press(screen, '✓ Confirmă codul QR', 'TouchableOpacity');
  await change(screen, 'Preț de vânzare (RON)', '45');
  await press(screen, '✓ Salvează piesa în stoc', 'TouchableOpacity');
  assert.equal(env.snapshot().drafts.length, 0);
  assert.equal(env.snapshot().stock[0].parentQr, 'BARA');
});

test('formularul barei pornește nebifat și persistă doar numele dotării suplimentare', async () => {
  const env = fixture();
  const Form = env.load('forms/caroserie/BaraFataForm.js').default;
  let saved;
  function Wrapper() {
    const [value, setValue] = React.useState(null);
    return React.createElement(Form, { value, onChange: next => { saved = next; setValue(next); }, photos: ['file:///main.jpg'] });
  }
  let screen;
  await act(async () => { screen = render(React.createElement(Wrapper)); });
  assert.equal(screen.root.findAllByType('Pressable').filter(node => node.props.accessibilityRole === 'checkbox').length, 54);
  assert.equal(screen.root.findAllByType('Pressable').some(node => node.props.accessibilityState?.checked), false);
  await press(screen, 'Proiectoare ceață', 'Pressable');
  await change(screen, 'Poziție', 'Stânga');
  await press(screen, '+ Adaugă exemplar', 'Button');
  await change(screen, 'Poziție', 'Dreapta', 1);
  assert.deepEqual(saved.components.map(item => item.position), ['Stânga', 'Dreapta']);
  await press(screen, 'Asociază fotografii', 'Button');
  await press(screen, 'Selectează', 'Pressable');
  await press(screen, 'Confirmă selecția', 'Button');
  assert.deepEqual(saved.components[0].photos, ['file:///main.jpg']);
  await change(screen, 'Dotare nouă', 'Suport personalizat');
  await press(screen, '+ Adaugă dotare nouă', 'Button');
  assert.deepEqual(JSON.parse(env.values.get('@kow_catalog_bara-fata-equipment')), [{ value: 'Suport personalizat', label: '' }]);
  await act(async () => { screen = render(React.createElement(Wrapper)); });
  const control = screen.root.findAllByType('Pressable').find(node => text(node) === 'Suport personalizat');
  assert.equal(control.props.accessibilityState.checked, false);
});


test('migrează o fotografie veche o singură dată chiar dacă este partajată între înregistrări', async () => {
  const env = fixture();
  const { persistLegacyPhotos } = env.load('services/legacyPhotos.js');
  const source = 'file:///cache/legacy.jpg';
  const unavailable = 'file:///cache/missing.jpg';
  const saved = await persistLegacyPhotos([
    { photos: [source, unavailable] },
    { photos: [source], units: [{ components: [{ photos: [source] }] }] },
  ]);
  assert.equal(env.copied.length, 1);
  assert.match(saved[0].photos[0], /^file:\/\/\/documents\/kow-photos\//);
  assert.equal(saved[0].photos[1], unavailable);
  assert.equal(saved[1].photos[0], saved[0].photos[0]);
  assert.equal(saved[1].units[0].components[0].photos[0], saved[0].photos[0]);
});

test('loturile și mașinile salvează fotografii persistente și permit eliminarea din formular', async () => {
  const env = fixture();
  env.values.set('@kow_lots', JSON.stringify([{ id: 'L1', name: 'Lot test', acquisitionAmount: 100, currency: 'RON' }]));
  env.values.set('@kow_donor_cars', JSON.stringify([{ id: 'C1', brand: 'BMW', model: 'E46', acquisitionAmount: 50, currency: 'RON', lotId: 'L1' }]));
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Loturi', 'Pressable');
  const lot = screen.root.findAllByType('Pressable').find(node => text(node).startsWith('Lot test ›'));
  assert.ok(lot);
  await act(async () => lot.props.onPress());
  await press(screen, 'Editează lotul', 'TouchableOpacity');
  await press(screen, 'Galerie', 'Button');
  assert.equal(env.copied.length, 2);
  await press(screen, 'Elimină fotografia 2', 'Pressable');
  await press(screen, 'Salvează lotul', 'TouchableOpacity');
  const savedLot = JSON.parse(env.values.get('@kow_lots'))[0];
  assert.deepEqual(savedLot.photos, [env.copied[0].to]);
  await press(screen, 'MAȘINI (1)', 'TouchableOpacity');
  const car = screen.root.findAllByType('Pressable').find(node => text(node).startsWith('BMW E46 ›'));
  assert.ok(car);
  await act(async () => car.props.onPress());
  await press(screen, 'Editează mașina', 'TouchableOpacity');
  await press(screen, 'Cameră', 'Button');
  await press(screen, 'Salvează mașina', 'TouchableOpacity');
  const savedCar = JSON.parse(env.values.get('@kow_donor_cars'))[0];
  assert.deepEqual(savedCar.photos, [env.copied[2].to]);
  assert.equal(savedCar.lotId, 'L1');
  env.denyPhotos();
  await press(screen, 'Editează mașina', 'TouchableOpacity');
  await press(screen, 'Cameră', 'Button');
  assert.equal(env.alerts.at(-1)[0], 'Permisiune necesară');
  assert.equal(env.copied.length, 3);
});

test('Ruby GT ascunde stocul epuizat și permite corecția și returul defect din arhivă', async () => {
  const env = fixture();
  env.values.set('@kow_stock_parts', JSON.stringify([{
    id: 'BARA', qrCode: 'OLD-TAG', partName: 'Bară vândută', quantity: 0, category: 'caroserie', location: 'Raft 2',
    photos: ['file:///original.jpg'], price: '120 RON', lotId: 'original',
  }]));
  env.values.set('@kow_sales', JSON.stringify([{
    id: 'old-sale', partId: 'BARA', qrCode: 'OLD-TAG', partName: 'Bară vândută',
    quantity: 1, total: 99, unitPrice: 99, date: '2021-08-03T11:00:00Z', customerName: 'Client', customerPhone: '0711', lotId: 'original',
  }]));
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Stoc piese', 'Pressable');
  assert.equal(screen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Bară vândută'), false);
  await press(screen, 'Acasă', 'Pressable');
  await press(screen, 'Arhivă', 'Pressable');
  const saleCard = screen.root.findAllByType('Pressable').find(node => text(node).startsWith('Bară vândută'));
  assert.ok(saleCard);
  await act(async () => saleCard.props.onPress());
  assert.equal(screen.root.findAllByType('Image').some(node => node.props.source.uri === 'file:///original.jpg'), true);
  await press(screen, 'Editează vânzarea', 'Button');
  await change(screen, 'Motiv', 'Corectare');
  await change(screen, 'Preț vânzare', '80');
  await press(screen, 'Salvează corecția', 'Button');
  assert.equal(env.snapshot().archivedSales[0].total, 80);
  await press(screen, 'Anulare / retur', 'Button');
  await change(screen, 'Motiv', 'Defect');
  await press(screen, 'Marchează ca defectă', 'Button');
  assert.equal(env.snapshot().returnedDefects[0].kind, 'defect');
  assert.equal(env.snapshot().returnAudit[0].audit.length, 2);
});

test('formularul barei păstrează generația istorică și oferă tip incomplet și poziții PDC fără dubluri', async () => {
  const env = fixture();
  const Form = env.load('forms/caroserie/BaraFataForm.js').default;
  let saved;
  function Wrapper() {
    const [value, setValue] = React.useState({ generation: 'F10', year: '1998', components: [] });
    return React.createElement(Form, { value, onChange: next => { saved = next; setValue(next); } });
  }
  let screen;
  await act(async () => { screen = render(React.createElement(Wrapper)); });
  await press(screen, 'Piesă incompletă', 'Pressable');
  assert.equal(saved.type, 'incompleta');
  assert.equal(saved.generation, 'F10');
  assert.equal(saved.year, '1998');
  assert.equal(screen.root.findAllByType('TextInput').some(node => node.props.accessibilityLabel === 'Generație'), false);
  await press(screen, 'Senzori parcare PDC', 'Pressable');
  await change(screen, 'Total senzori PDC', '4');
  await press(screen, 'Poziția 2', 'Pressable');
  await press(screen, '+ Adaugă grup', 'Button');
  const options = screen.root.findAllByType('Pressable').filter(node => node.props.accessibilityLabel === 'Poziția 2');
  assert.equal(options.length, 2);
  assert.equal(options[0].props.accessibilityState.checked, true);
  assert.equal(options[1].props.disabled, true);
});

test('Android Back confirmă abandonarea, revine la căutarea din stoc și cere confirmare la ieșire', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Stoc piese', 'Pressable');
  const search = screen.root.findAllByType('TextInput').find(node => String(node.props.placeholder).includes('Caută piesă'));
  assert.ok(search);
  await act(async () => search.props.onChangeText('OEM 123'));
  await act(async () => env.back());
  await press(screen, 'Adaugă piesă', 'Pressable');
  await change(screen, 'Introdu codul QR', 'KOW-1002');
  await act(async () => env.back());
  const warning = env.alerts.at(-1);
  assert.equal(warning[0], 'Abandonezi modificările?');
  await act(async () => warning[2].find(item => item.text === 'Abandonează').onPress());
  await act(async () => env.back());
  assert.equal(env.alerts.at(-1)[0], 'Închizi aplicația?');
});

test('toate butoanele de catalog randează fotografia asociată și au fallback vectorial la eșec', async () => {
  const env = fixture();
  const { categoryRegistry, bodyworkSubcategories } = env.load('config/categories.js');
  const { RubyButton } = env.load('components/RubyControls.js');
  const items = [...categoryRegistry, ...bodyworkSubcategories];
  let screen;
  await act(async () => {
    screen = render(React.createElement(React.Fragment, null, items.map(item =>
      React.createElement(RubyButton, { key: item.id, art: item.id, label: item.label || item.name, onPress() {} }))));
  });
  const photos = screen.root.findAllByType('Image');
  assert.equal(photos.length, items.length);
  assert.deepEqual(photos.map(photo => photo.props.source), items.map(item => `../assets/ruby/${item.id === 'trim' ? 'ornament' : item.id}.webp`));
  assert.ok(photos.every(photo => photo.props.resizeMode === 'contain' && photo.props.style.width === '100%'));
  await act(async () => photos[0].props.onError());
  assert.equal(screen.root.findAllByType('Image').length, items.length - 1);
  assert.ok(screen.root.findAllByType('Path').length);
});

test('autocomplete memorează la confirmare și regăsește valoarea după remontare', async () => {
  const env = fixture();
  const SmartInput = env.load('components/SmartInput.js').default;
  const form = initial => {
    const [value, setValue] = React.useState(initial);
    return React.createElement(SmartInput, { label: 'Marcă', catalog: 'carMake', value, onChangeText: setValue });
  };
  let screen;
  await act(async () => { screen = render(React.createElement(form, '')); });
  const input = screen.root.findByType('TextInput');
  await act(async () => input.props.onChangeText('BMW'));
  assert.equal(env.values.get('@kow_catalog_carMake'), undefined);
  await act(async () => input.props.onEndEditing({ nativeEvent: { text: 'BMW' } }));
  assert.deepEqual(JSON.parse(env.values.get('@kow_catalog_carMake')), [{ value: 'BMW', label: '' }]);
  await act(async () => { screen = render(React.createElement(form, '')); });
  await act(async () => screen.root.findByType('TextInput').props.onFocus({}));
  await change(screen, 'Marcă', 'BM');
  await press(screen, 'BMW', 'Pressable');
  assert.equal(screen.root.findByType('TextInput').props.value, 'BMW');
});

test('autocomplete clienți găsește omonimii și completează perechea', async () => {
  const env = fixture();
  const CustomerFields = env.load('components/CustomerFields.js').default;
  const sales = [
    { customerName: 'Ion Popescu', customerPhone: '0711 111 111' },
    { customerName: 'Ion Popescu', customerPhone: '0722 222 222' },
  ];
  function Form() {
    const [name, onName] = React.useState('');
    const [phone, onPhone] = React.useState('');
    return React.createElement(CustomerFields, { sales, name, onName, phone, onPhone });
  }
  let screen;
  await act(async () => { screen = render(React.createElement(Form)); });
  await change(screen, 'Client', 'Ion');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Ion Popescu · 0711 111 111'));
  await press(screen, 'Ion Popescu · 0722 222 222', 'Pressable');
  assert.deepEqual(screen.root.findAllByType('TextInput').map(node => node.props.value), ['Ion Popescu', '0722 222 222']);
});

test('cardurile de vânzări pornesc cu cele noi și pot inversa ordinea păstrând căutarea', async () => {
  const env = fixture();
  const History = env.load('components/HistoryList.js').default;
  const sales = [
    { id: 'old', date: '2021-08-03T11:00:00Z', partName: 'Bară veche', quantity: 1, total: 70 },
    { id: 'new', date: '2024-08-03T11:00:00Z', partName: 'Bară nouă', quantity: 1, total: 90 },
  ];
  let screen;
  await act(async () => { screen = render(React.createElement(History, { sales, stock: [], onOpen() {} })); });
  const cards = () => screen.root.findAllByType('Pressable').map(node => node.props.accessibilityLabel).filter(label => label?.startsWith('Bară'));
  assert.deepEqual(cards(), ['Bară nouă', 'Bară veche']);
  await change(screen, 'Caută cod, QR sau nume', 'Bară');
  await press(screen, 'Cele mai noi → cele mai vechi', 'Pressable');
  assert.deepEqual(cards(), ['Bară veche', 'Bară nouă']);
  assert.equal(screen.root.findByType('TextInput').props.value, 'Bară');
});

test('modelele sunt memorate pe marcă, resetate la schimbare și restaurate la remontare', async () => {
  const env = fixture();
  const { default: Fields, VehicleCatalogProvider } = env.load('components/VehicleFields.js');
  const records = [{ brand: 'BMW', model: 'E34' }, { carMake: 'Audi', carModel: 'A4' }, { model: 'Neasociat' }];
  function Form() {
    const [[make, model], set] = React.useState(['BMW', '']);
    return React.createElement(VehicleCatalogProvider, { records },
      React.createElement(Fields, { make, model, onChange: (brand, name) => set([brand, name]) }));
  }
  let screen;
  await act(async () => { screen = render(React.createElement(Form)); });
  const model = () => screen.root.findAllByType('TextInput').find(node => node.props.accessibilityLabel === 'Model');
  await change(screen, 'Model', 'E3');
  await act(async () => model().props.onFocus({}));
  await press(screen, 'E34', 'Pressable');
  await change(screen, 'Model', 'E39');
  await act(async () => model().props.onEndEditing({ nativeEvent: { text: 'E39' } }));
  await change(screen, 'Marcă', 'Audi');
  assert.equal(model().props.value, '');
  await change(screen, 'Model', 'E3');
  await act(async () => model().props.onFocus({}));
  assert.equal(screen.root.findAllByType('Pressable').some(node => text(node) === 'E39'), false);
  await act(async () => { screen = render(React.createElement(Form)); });
  await change(screen, 'Model', 'E3');
  await act(async () => model().props.onFocus({}));
  await press(screen, 'E39', 'Pressable');
  assert.equal(model().props.value, 'E39');
  assert.ok(!JSON.parse(env.values.get('@kow_catalog_vehicle-pairs')).some(item => item.value === 'Neasociat'));
});

test('categorii din Acasă deschid stocul scoped, iar Rapoarte deschide secțiunea financiară', async () => {
  const env = fixture();
  const items = [
    { id: 'B1', partName: 'Bară eligibilă', qrCode: 'B1', category: 'caroserie', subcategory: 'bara_fata', quantity: 3, price: '10 RON' },
    { id: 'B2', partName: 'Bară epuizată', qrCode: 'B2', category: 'caroserie', subcategory: 'bara_fata', quantity: 0 },
    { id: 'B3', partName: 'Far eligibil', qrCode: 'B3', category: 'caroserie', subcategory: 'faruri', quantity: 7 },
  ];
  env.values.set('@kow_stock_parts', JSON.stringify(items));
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Categorii', 'Pressable');
  await press(screen, 'Caroserie și exterior', 'Pressable');
  await press(screen, 'Bară față', 'Pressable');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Total piese: 3'));
  await press(screen, 'Bară eligibilă', 'Pressable');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Detalii piesă'));
  await act(async () => env.back());
  await act(async () => env.back());
  await act(async () => env.back());
  await act(async () => env.back());
  await press(screen, 'Rapoarte', 'Pressable');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'GENERAL'));
});

test('Enter focalizează Raft → Coloană → Nivel și apoi închide tastatura', async () => {
  const events = [];
  const env = fixture();
  const { FocusScope } = env.load('components/PageScroll.js');
  const SmartInput = env.load('components/SmartInput.js').default;
  let screen;
  // The host test double supplies native refs and supports Keyboard.dismiss below.
  env.keyboard(() => events.push('închisă'));
  await act(async () => {
    screen = create(React.createElement(FocusScope, null, ['Raft', 'Coloană', 'Nivel'].map(label =>
      React.createElement(SmartInput, { key: label, label, focusLast: label === 'Nivel', value: '', onChangeText() {} }))), {
      createNodeMock: element => element.type === 'TextInput' ? { focus: () => events.push(element.props.accessibilityLabel) } : null,
    });
    screens.push(screen);
  });
  for (const input of screen.root.findAllByType('TextInput')) {
    assert.equal(input.props.blurOnSubmit, false);
    await act(async () => input.props.onSubmitEditing({ nativeEvent: { text: '' } }));
  }
  assert.deepEqual(events, ['Coloană', 'Nivel', 'închisă']);
});

test('lista compactă afișează un singur plus și permite golirea manuală a codului', async () => {
  const env = fixture();
  const { CodeList } = env.load('components/ComponentForm.js');
  function Form() {
    const [values, onChange] = React.useState(['OEM 1']);
    return React.createElement(CodeList, { label: 'Cod OEM', values, onChange });
  }
  let screen;
  await act(async () => { screen = render(React.createElement(Form)); });
  await press(screen, 'Adaugă cod', 'Pressable');
  assert.equal(screen.root.findAllByType('TextInput').length, 2);
  assert.equal(screen.root.findAllByType('Pressable').filter(node => node.props.accessibilityLabel === 'Adaugă cod').length, 1);
  assert.ok(screen.root.findAllByType('TextInput').every(node => node.props.placeholder === 'Cod OEM'));
  await change(screen, 'Cod OEM', '', 0);
  assert.equal(screen.root.findAllByType('TextInput')[0].props.value, '');
});

test('registrul R7 are zece formulare speciale și păstrează formularul general pentru Aripă spate, Prag și Grilă', async () => {
  const env = fixture();
  const { bodyworkForms, bodyworkSchemas } = env.load('forms/caroserie/registry.js');
  assert.equal(Object.keys(bodyworkForms).length, 17);
  for (const id of ['bara_fata', 'aripa_spate', 'prag', 'grila']) assert.equal(bodyworkForms[id], undefined);
  const screensByKind = {
    bara_spate: 'Radar trafic transversal spate', aripa_fata: 'Grilă / ornament ventilație',
    capota: 'Balamale active (protecție pietoni)', portbagaj: 'Lunetă cu deschidere separată', usa: 'Geam fără ramă',
    carenaj: 'Spre față', scuturi: 'Tip scut', geamuri: 'Geam dublu', trapa_panoramic: 'Motor deschidere geam', oglinzi: 'Heliomată (antiorbire automată)',
  };
  for (const [id, label] of Object.entries(screensByKind)) {
    let screen;
    await act(async () => { screen = render(React.createElement(bodyworkForms[id], { onChange() {} })); });
    const controls = screen.root.findAll(node => typeof node.type === 'string' && node.props.accessibilityLabel);
    assert.ok(controls.some(node => node.props.accessibilityLabel === label), id);
    assert.ok(!controls.some(node => ['Denumire piesă', 'Introdu codul QR', 'Preț', 'Poziție / parte'].includes(node.props.accessibilityLabel)), id);
  }
  assert.equal(bodyworkSchemas.aripa_fata.groups.flatMap(group => group.items).length, 10);
  assert.equal(bodyworkSchemas.oglinzi.attributes.length, 10);
  assert.equal(bodyworkSchemas.oglinzi.extras, undefined);
  assert.equal(bodyworkSchemas.scuturi.groups, undefined);
});

test('salvare și editare R8 prin pagina specială, cu cod și atribut intern vizibile în detalii', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Adaugă piesă', 'Pressable');
  await press(screen, 'Caroserie și exterior', 'Pressable');
  await press(screen, 'Capotă', 'Pressable');
  await press(screen, 'Piesă incompletă', 'Pressable');
  await press(screen, 'Facelift', 'Pressable');
  await press(screen, 'Non-facelift', 'Pressable');
  await press(screen, 'Balamale active (protecție pietoni)', 'Pressable');
  await press(screen, 'Duze spălare parbriz', 'Pressable');
  await press(screen, 'Duze încălzite', 'Pressable');
  await change(screen, 'Cod', 'DUZE-01');
  await press(screen, 'Cameră', 'Pressable');
  await act(async () => env.back());
  await change(screen, 'Denumire piesă', 'Capotă test');
  await change(screen, 'Introdu codul QR', 'KOW-1003');
  await press(screen, '✓ Confirmă codul QR', 'Pressable');
  await press(screen, 'Depozit', 'Pressable');
  await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
  const initial = env.snapshot().stock.find(item => item.qrCode === 'KOW-1003');
  assert.deepEqual(initial.bodywork.flags, { Facelift: true, 'Non-facelift': true, 'Balamale active (protecție pietoni)': true });
  assert.equal(initial.assemblyStatus, 'Incompletă');
  assert.equal(initial.bodywork.components.length, 1);
  assert.deepEqual(initial.bodywork.components[0].attributes, { 'Duze încălzite': true });
  assert.deepEqual(initial.bodywork.components[0].codes, ['DUZE-01']);
  assert.deepEqual(initial.bodywork.components[0].photos, [env.copied[0].to]);
  await press(screen, 'Stoc piese', 'Pressable');
  await change(screen, 'Caută în stoc', 'incompletă');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Incompletă'));
  await change(screen, 'Caută în stoc', 'duze01');
  await press(screen, 'Capotă test', 'Pressable');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Duze încălzite'));
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Stare ansamblu'));
  await press(screen, 'Editează', 'Button');
  await openBodywork(screen, 'Capotă');
  await press(screen, 'Duze încălzite', 'Pressable');
  await press(screen, 'Înapoi', 'Pressable');
  await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
  assert.equal(env.snapshot().stock.find(item => item.qrCode === 'KOW-1003').bodywork.components[0].attributes['Duze încălzite'], false);
});

test('R9 verifică identificarea, redeschiderea, salvarea și editarea tuturor subcategoriilor aprobate', async () => {
  const env = fixture();
  const AddPart = env.load('AddPartScreen.js').default;
  const SpecialFormPage = env.load('forms/caroserie/SpecialFormPage.js').default;
  const { bodyworkForms } = env.load('forms/caroserie/registry.js');
  const { bodyworkSubcategories } = env.load('config/categories.js');
  const hasText = (screen, value) => screen.root.findAllByType('Text').some(node => text(node) === value);
  const items = bodyworkSubcategories.filter(item => Object.hasOwn(bodyworkForms, item.id) ||
    ['bara_fata', 'aripa_spate', 'prag', 'grila'].includes(item.id));
  for (const [index, item] of items.entries()) {
    let saved;
    let screen;
    const onSavePartToStock = async part => { saved = part; };
    await act(async () => {
      screen = render(React.createElement(AddPart, { goBack() {}, onSavePartToStock }));
    });
    if (item.id === 'portbagaj') continue; // R15 verifies each variant separately.
    const name = `Piesă ${item.name}`;
    const qrCode = `KOW-${2000 + index}`;
    await change(screen, 'Introdu codul QR', qrCode);
    await press(screen, '✓ Confirmă codul QR', 'Pressable');
    await press(screen, 'Caroserie și exterior', 'Pressable');
    await press(screen, item.name, 'Pressable');
    const special = item.id === 'bara_fata' || Object.hasOwn(bodyworkForms, item.id);
    assert.equal(screen.root.findAllByType(SpecialFormPage).length, Number(special), item.id);
    const painted = !['carenaj', 'scuturi', 'grila', 'geamuri', 'trapa_panoramic', 'faruri', 'stopuri', 'trager'].includes(item.id);
    if (special) {
      assert.ok(hasText(screen, item.name));
      assert.ok(hasText(screen, `Identificare ${item.name.toLocaleLowerCase('ro')}`));
      const labels = screen.root.findAllByType('TextInput').map(node => node.props.accessibilityLabel);
      for (const label of ['Marcă', 'Model', ...(['fata_completa', 'capota', 'aripa_fata', 'aripa_spate', 'usa', 'portbagaj'].includes(item.id) ? [] : ['Cod OEM', 'Cod producător'])]) {
        assert.equal(labels.filter(value => value === label).length, 1, `${item.id} – ${label}`);
      }
      const simple = ['geamuri', 'oglinzi', 'fata_completa', 'maner', 'ornament', 'bandou'].includes(item.id);
      assert.equal(screen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Piesă incompletă'), !simple);
      assert.equal(labels.includes('Culoare'), painted);
      assert.equal(labels.includes('Cod vopsea'), painted);
      if (painted) await change(screen, 'Culoare', 'Rubin');
      assert.equal(screen.root.findAllByType('TextInput').some(node => node.props.accessibilityLabel === 'Introdu codul QR'), item.id === 'fata_completa');
      if (item.id === 'maner') await press(screen, 'Stânga față', 'Pressable');
      if (item.id === 'trapa_panoramic') await press(screen, 'Motor deschidere geam', 'Pressable');
      await press(screen, 'Înapoi', 'Pressable');
      assert.ok(hasText(screen, `Subcategorie: ${item.name}`));
      await press(screen, 'Caroserie și exterior', 'Pressable');
      await press(screen, item.name, 'Pressable');
      if (painted) assert.equal(screen.root.findAllByType('TextInput').find(node => node.props.accessibilityLabel === 'Culoare').props.value, 'Rubin');
      if (item.id === 'trapa_panoramic') {
        assert.equal(screen.root.findByType(bodyworkForms[item.id]).props.value.components[0].name, 'Motor deschidere geam');
      }
      await press(screen, item.id === 'fata_completa' ? 'Înapoi' : '✓ Salvează datele și continuă', 'Pressable');
      assert.equal(screen.root.findAllByType(SpecialFormPage).length, 0);
    }
    const findInput = label => screen.root.findAllByType('TextInput').find(node => node.props.accessibilityLabel === label);
    if (!painted) assert.equal(findInput('Culoare / cod culoare'), undefined);
    if (special && item.id !== 'fata_completa') assert.equal(findInput('Denumire piesă').props.value, item.name);
    await change(screen, 'Denumire piesă', name);
    await press(screen, 'Depozit', 'Pressable');
    await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
    assert.equal(saved?.subcategory, item.id);
    assert.equal(saved.qrCode, qrCode);
    if (special && painted) assert.equal(saved.color, 'Rubin');
    if (['bara_fata', 'capota'].includes(item.id)) assert.equal(saved.position, 'Față');
    if (['bara_spate', 'portbagaj'].includes(item.id)) assert.equal(saved.position, 'Spate');

    await act(async () => {
      screen.update(React.createElement(AddPart, { key: 'edit', mode: 'edit', existingPart: saved, goBack() {}, onSavePartToStock }));
    });
    if (special) {
      await openBodywork(screen, item.name);
      assert.ok(hasText(screen, item.name));
      await press(screen, 'Înapoi', 'Pressable');
    } else {
      assert.ok(!hasText(screen, 'Editează datele specifice'));
    }
    await change(screen, 'Denumire piesă', name + ' editată');
    await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
    assert.equal(saved.partName, name + ' editată');
    assert.equal(saved.subcategory, item.id);
    if (item.id === 'trapa_panoramic') assert.equal(saved.bodywork.components[0].name, 'Motor deschidere geam');
  }
});

test('R8 păstrează datele speciale când o ciornă din De postat este redeschisă și salvată', async () => {
  const env = fixture({
    version: 1, stock: [], sales: [], usedQr: [], drafts: [{
      id: 'draft-r8', category: 'caroserie', subcategory: 'usa', subcategoryName: 'Ușă', partName: 'Ușă de postat',
      bodywork: { id: 'usa', schemaVersion: 1, flags: { 'Geam fără ramă': true } },
    }],
  });
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'De postat (1)', 'Pressable');
  await press(screen, 'Editează ciorna', 'Pressable');
  await openBodywork(screen, 'Ușă');
  await press(screen, 'Ușă culisantă', 'Pressable');
  await act(async () => env.back());
  await press(screen, 'Salvează ciorna', 'Pressable');
  assert.deepEqual(env.snapshot().drafts[0].bodywork.flags, { 'Geam fără ramă': true, 'Ușă culisantă': true });
  await press(screen, 'Editează ciorna', 'Pressable');
  await openBodywork(screen, 'Ușă');
  assert.equal(screen.root.findAllByType('Pressable').find(node => node.props.accessibilityLabel === 'Ușă culisantă').props.accessibilityState.checked, true);
});

test('R8 adaugă categoria din dialog cu validare și memorează doar la confirmare', async () => {
  const env = fixture();
  const AddPart = env.load('AddPartScreen.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(AddPart)); });
  const input = () => screen.root.findAllByType('TextInput').some(node => node.props.placeholder === 'Denumire categorie');
  const confirm = () => screen.root.findAllByType('Pressable').find(node => node.props.accessibilityLabel === 'Adaugă');
  assert.equal(input(), false);
  await press(screen, 'Adaugă categorie', 'Pressable');
  assert.equal(confirm().props.disabled, true);
  await change(screen, 'Denumire categorie', 'Caroserie și exterior');
  assert.equal(confirm().props.disabled, true);
  await change(screen, 'Denumire categorie', 'Categorie de test');
  const dialog = screen.root.findAllByType('Modal').find(node => node.props.transparent);
  const cancel = dialog.findAllByType('Pressable').find(node => node.props.accessibilityLabel === 'Anulează');
  await act(async () => cancel.props.onPress());
  assert.equal(input(), false);
  assert.equal(env.values.has('@kow_catalog_categories'), false);
  await press(screen, 'Adaugă categorie', 'Pressable');
  await change(screen, 'Denumire categorie', '  Categorie de test  ');
  await press(screen, 'Adaugă', 'Pressable');
  assert.equal(input(), false);
  assert.equal(JSON.parse(env.values.get('@kow_catalog_categories'))[0].value, 'Categorie de test');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Categorie de test'));
});

test('scutul păstrează secțiunile când tipul se schimbă și catalogul memorat după remontare', async () => {
  const env = fixture();
  const Form = env.load('forms/caroserie/ScuturiForm.js').default;
  let latest;
  function Wrapper() {
    const [value, setValue] = React.useState(null);
    return React.createElement(Form, { value, onChange: next => { latest = next; setValue(next); } });
  }
  let screen;
  await act(async () => { screen = render(React.createElement(Wrapper)); });
  await change(screen, 'Tip scut', 'Scut bară față');
  await press(screen, 'Adaugă secțiune', 'Pressable');
  await press(screen, 'Central', 'Pressable');
  await change(screen, 'Cod', 'SCUT-C');
  await change(screen, 'Tip scut', 'Scut particular');
  const input = screen.root.findAllByType('TextInput').find(node => node.props.accessibilityLabel === 'Tip scut');
  await act(async () => input.props.onEndEditing({ nativeEvent: { text: 'Scut particular' } }));
  assert.ok(JSON.parse(env.values.get('@kow_catalog_scuturi/Tip scut')).some(item => item.value === 'Scut particular'));
  assert.equal(latest.components[0].codes[0], 'SCUT-C');
  assert.ok(!screen.root.findAllByType('TextInput').some(node => node.props.accessibilityLabel === 'Cod'));
  await change(screen, 'Tip scut', 'Scut bară față');
  assert.ok(screen.root.findAllByType('TextInput').some(node => node.props.value === 'SCUT-C'));
});

test('R9 preia identificarea din proveniență și păstrează editările între pagini și la salvare', async () => {
  const env = fixture();
  const AddPart = env.load('AddPartScreen.js').default;
  const lots = [{ id: 'L1', name: 'Lot R9' }];
  const donorCars = [
    { id: 'D1', lotId: 'L1', brand: 'BMW', model: 'E34', year: '2002', colorCode: 'CODE1' },
    { id: 'D2', lotId: 'L1', brand: 'BMW', model: 'E39', year: '2003', colorCode: 'CODE2' },
  ];
  let screen;
  let saved;
  await act(async () => { screen = render(React.createElement(AddPart, {
    lots, donorCars, goBack() {}, onSavePartToStock: async part => { saved = part; },
  })); });
  const input = label => screen.root.findAllByType('TextInput').find(node => node.props.accessibilityLabel === label).props.value;
  await press(screen, 'Dintr-o mașină', 'Pressable');
  await press(screen, 'BMW E342002Lot: Lot R9', 'Pressable');
  await press(screen, 'Caroserie și exterior', 'Pressable');
  await press(screen, 'Bară spate', 'Pressable');
  assert.equal(input('Marcă'), 'BMW');
  assert.equal(input('Model'), 'E34');
  assert.equal(input('Cod vopsea'), 'CODE1');
  await change(screen, 'Model', 'E34 Touring');
  await change(screen, 'Cod vopsea', 'MANUAL');
  await change(screen, 'Cod OEM', 'OEM1');
  await press(screen, 'Adaugă cod', 'Pressable');
  await change(screen, 'Cod OEM', 'OEM2', 1);
  await change(screen, 'Cod producător', 'PROD1');
  await press(screen, 'Adaugă asociere de compatibilitate', 'Pressable');
  await change(screen, 'Marcă', 'BMW', 1);
  await change(screen, 'Model', 'E34', 1);
  await press(screen, 'Înapoi', 'Pressable');
  assert.equal(input('Model'), 'E34 Touring');
  assert.equal(input('Cod OEM'), 'OEM1');
  await press(screen, 'BMW E392003Lot: Lot R9', 'Pressable');
  assert.equal(input('Model'), 'E34 Touring');
  await openBodywork(screen, 'Bară spate');
  assert.equal(input('Cod vopsea'), 'MANUAL');
  assert.equal(input('Cod producător'), 'PROD1');
  await press(screen, '✓ Salvează datele și continuă', 'Pressable');
  await change(screen, 'Introdu codul QR', 'KOW-1004');
  await press(screen, '✓ Confirmă codul QR', 'Pressable');
  await change(screen, 'Denumire piesă', 'Bară spate test');
  await press(screen, 'Depozit', 'Pressable');
  await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
  assert.deepEqual(saved.oemCodes, ['OEM1', 'OEM2']);
  assert.deepEqual(saved.producerCodes, ['PROD1']);
  assert.equal(saved.bodywork.compatibilities[0].model, 'E34');
  assert.deepEqual(saved.compatibilities, saved.bodywork.compatibilities);
  assert.equal(saved.donorCarId, 'D2');
  assert.equal(saved.lotId, 'L1');
  assert.equal(saved.year, '2003');
  assert.equal(saved.colorCode, 'MANUAL');
  assert.equal(saved.carModel, 'E34 Touring');
});

test('R9 ascunde pozițiile prestabilite la accesorii și păstrează poziția editabilă pentru rest', async () => {
  const env = fixture();
  const cases = [
    ['BaraFataForm', 'Grilă laterală stânga', 'Stânga', 'Proiectoare ceață'],
    ['BaraSpateForm', 'Catadioptru dreapta', 'Dreapta', 'Ornament cromat'],
    ['CarenajRoataForm', 'Spre față', 'Față', 'Conductă răcire frâne'],

    ['PortbagajHayonForm', 'Stop central frână', 'Centru', 'Amortizor hayon'],
  ];
  for (const [file, fixed, position, editable] of cases) {
    const Form = env.load(`forms/caroserie/${file}.js`).default;
    let saved;
    function Wrapper() {
      const [value, setValue] = React.useState(null);
      return React.createElement(Form, { value, onChange: next => { saved = next; setValue(next); } });
    }
    let screen;
    await act(async () => { screen = render(React.createElement(Wrapper)); });
    const fields = () => screen.root.findAllByType('TextInput').filter(node => node.props.accessibilityLabel === 'Poziție');
    await press(screen, fixed, 'Pressable');
    assert.equal(fields().length, 0, fixed);
    assert.equal(saved.components[0].position, position);
    await press(screen, editable, 'Pressable');
    assert.equal(fields().length, 1, editable);
    await change(screen, 'Poziție', 'Centru');
    assert.equal(saved.components[1].position, 'Centru');
  }
});

test('R10 păstrează ștergerea manuală a numelui și salvează poziții multiple la ușă', async () => {
  const env = fixture();
  const AddPart = env.load('AddPartScreen.js').default;
  let screen;
  let saved;
  await act(async () => { screen = render(React.createElement(AddPart, {
    goBack() {}, onSavePartToStock: async part => { saved = part; },
  })); });
  await openBodywork(screen, 'Ușă');
  await press(screen, '✓ Salvează datele și continuă', 'Pressable');
  const getName = () => screen.root.findAllByType('TextInput').find(node => node.props.accessibilityLabel === 'Denumire piesă').props.value;
  assert.equal(getName(), 'Ușă');
  await change(screen, 'Denumire piesă', '');
  await openBodywork(screen, 'Ușă');
  await press(screen, '✓ Salvează datele și continuă', 'Pressable');
  assert.equal(getName(), '');
  await change(screen, 'Denumire piesă', 'Ușă proprie');
  await press(screen, 'Stânga față', 'Pressable');
  await press(screen, 'Dreapta spate', 'Pressable');
  await openBodywork(screen, 'Ușă');
  await press(screen, 'Difuzor normal', 'Pressable');
  await change(screen, 'Marcă / model difuzor', 'Bose custom');
  await press(screen, '+ Adaugă exemplar', 'Pressable');
  await change(screen, 'Marcă / model difuzor', 'Harman Kardon', 1);
  await press(screen, '✓ Salvează datele și continuă', 'Pressable');
  assert.equal(getName(), 'Ușă proprie');
  await change(screen, 'Introdu codul QR', 'KOW-1005');
  await press(screen, '✓ Confirmă codul QR', 'Pressable');
  await press(screen, 'Depozit', 'Pressable');
  await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
  assert.deepEqual(saved.position, ['Stânga față', 'Dreapta spate']);
  assert.deepEqual(saved.bodywork.components.map(item => item.speakerModel), ['Bose custom', 'Harman Kardon']);
  assert.deepEqual(JSON.parse(env.values.get('@kow_catalog_speaker-model')).map(item => item.value), ['Bose custom', 'Harman Kardon']);
});

test('R11 păstrează pozițiile aprobate la Bară spate și modulele aprobate pentru Hayon', async () => {
  const env = fixture();
  let screen;
  const renderForm = async filename => {
    const Form = env.load(filename).default;
    function Wrapper() {
      const [value, setValue] = React.useState();
      return React.createElement(Form, { value, onChange: setValue });
    }
    await act(async () => { screen = render(React.createElement(Wrapper)); });
  };
  const positionFields = () => screen.root.findAllByType('TextInput').filter(node => node.props.accessibilityLabel === 'Poziție');
  await renderForm('forms/caroserie/BaraSpateForm.js');
  for (const name of ['Senzor deschidere portbagaj cu piciorul', 'Antenă Keyless', 'Instalație electrică', 'Modul electronic']) {
    await press(screen, name, 'Pressable');
    assert.equal(positionFields().length, 0, name);
  }
  for (const [index, name] of ['Ornament evacuare', 'Bandou bară spate', 'Ornament cromat', 'Scut inferior bară spate', 'Ghidaje laterale'].entries()) {
    await press(screen, name, 'Pressable');
    assert.equal(positionFields().length, index + 1, name);
  }
  await renderForm('forms/caroserie/PortbagajHayonForm.js');
  assert.ok(!screen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Buton portbagaj + iluminare număr'));
  await press(screen, 'Buton deschidere exterior', 'Pressable');
  await press(screen, 'Modul iluminare număr / deschidere hayon', 'Pressable');
  assert.equal(screen.root.findAllByType('TextInput').filter(node => node.props.accessibilityLabel === 'Cod').length, 2);
});

test('R10 afișează potrivirile FR în cardurile Acasă și Stoc, cu valorile reale ale câmpurilor ascunse', async () => {
  const env = fixture();
  env.values.set('@kow_stock_parts', JSON.stringify([{
    id: 'CAR1', partName: 'Aripă Front', carModel: 'Leon FR', oemCode: 'ZFR2', category: 'caroserie',
    bodywork: { id: 'aripa_fata', fields: { 'Tip aripă': 'FR Sport' } }, quantity: 1,
  }]));
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  const marked = () => screen.root.findAllByType('Text').filter(node => {
    for (let parent = node.parent; parent; parent = parent.parent) {
      if (parent.type === 'View' && parent.props.accessibilityElementsHidden) return false;
    }
    return node.props.style?.backgroundColor === '#B90819' && node.props.style?.color === '#FFFFFF';
  }).map(text);
  await change(screen, 'Caută în stoc…', 'fr');
  assert.deepEqual(marked().sort(), ['FR', 'FR', 'FR', 'Fr'].sort());
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Tip aripă: FR Sport'));
  await press(screen, 'Stoc piese', 'Pressable');
  await change(screen, 'Caută în stoc', 'fR');
  assert.deepEqual(marked().sort(), ['FR', 'FR', 'FR', 'Fr'].sort());
});

test('R10 schimbă poziția după tipul geamului și conservă vopseaua istorică ascunsă', async () => {
  const env = fixture();
  const AddPart = env.load('AddPartScreen.js').default;
  const existingPart = {
    id: 'GEAM', qrCode: 'GEAM', category: 'caroserie', subcategory: 'geamuri', subcategoryName: 'Geamuri', partName: 'Geam vechi',
    color: 'Rubin', colorCode: 'RUBY1', locationType: 'Depozit',
    bodywork: { id: 'geamuri', fields: { 'Tip geam': 'Parbriz' } },
  };
  let saved;
  let screen;
  await act(async () => { screen = render(React.createElement(AddPart, {
    existingPart, mode: 'edit', goBack() {}, onSavePartToStock: async part => { saved = part; },
  })); });
  await openBodywork(screen, 'Geamuri');
  assert.ok(!screen.root.findAllByType('TextInput').some(node => ['Culoare', 'Cod vopsea'].includes(node.props.accessibilityLabel)));
  await change(screen, 'Tip geam', 'Lunetă');
  await press(screen, '✓ Salvează datele și continuă', 'Pressable');
  await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
  assert.equal(saved.position, 'Spate');
  assert.equal(saved.partName, 'Geam vechi');
  assert.equal(saved.color, 'Rubin');
  assert.equal(saved.colorCode, 'RUBY1');
});

test('R11 Faruri sincronizează Set complet și păstrează un singur rând de acțiuni pentru coduri multiple', async () => {
  const env = fixture();
  const AddPart = env.load('AddPartScreen.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(AddPart)); });
  await openBodywork(screen, 'Faruri');
  await press(screen, 'Set complet', 'Pressable');
  await press(screen, 'OEM', 'Pressable');
  await press(screen, 'Droser / Balast Xenon', 'Pressable');
  await change(screen, 'Cod', 'X1');
  const controls = label => screen.root.findAllByType('Pressable').filter(node => node.props.accessibilityLabel === label);
  const component = screen.root.findAllByType('TextInput').find(node => node.props.accessibilityLabel === 'Cod');
  let group = component.parent;
  while (group && !group.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Adaugă cod')) group = group.parent;
  await act(async () => group.findAllByType('Pressable').find(node => node.props.accessibilityLabel === 'Adaugă cod').props.onPress());
  assert.equal(controls('Elimină exemplarul').length, 1);
  assert.equal(controls('+ Adaugă exemplar').length, 1);
  await press(screen, '+ Adaugă exemplar', 'Pressable');
  assert.equal(controls('Elimină exemplarul').length, 2);
  assert.equal(controls('+ Adaugă exemplar').length, 1);
  await press(screen, '✓ Salvează datele și continuă', 'Pressable');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Stânga, Dreapta'));
  assert.ok(screen.root.findAllByType('TextInput').some(node => node.props.accessibilityLabel === 'Cantitate'));
});

test('R11 Stopuri păstrează trei din patru poziții și salvează coduri și fotografii pe poziție', async () => {
  const env = fixture();
  const AddPart = env.load('AddPartScreen.js').default;
  let screen;
  let saved;
  await act(async () => { screen = render(React.createElement(AddPart, { goBack() {},
    onSavePartToStock: async part => { saved = part; },
  })); });
  await openBodywork(screen, 'Stopuri');
  await press(screen, 'Montaj', 'Pressable');
  await press(screen, 'Stop interior – pe hayon', 'Pressable');
  await press(screen, 'Configurație stopuri', 'Pressable');
  await press(screen, '4', 'Pressable');
  await press(screen, 'Set complet', 'Pressable');
  await press(screen, 'Aripă dreapta', 'Pressable');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === '3 / 4'));
  await change(screen, 'Cod OEM', 'STOP-LEFT', 1);
  await change(screen, 'Cod producător', 'PROD-3', 1);
  await press(screen, 'Cameră', 'Pressable');
  await press(screen, '✓ Salvează datele și continuă', 'Pressable');
  await change(screen, 'Introdu codul QR', 'KOW-1006');
  await press(screen, '✓ Confirmă codul QR', 'Pressable');
  await press(screen, 'Depozit', 'Pressable');
  await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
  assert.equal(saved.quantity, 1);
  assert.deepEqual(saved.position, ['Stânga', 'Dreapta']);
  assert.deepEqual(saved.bodywork.components.map(item => item.slot), ['Aripă stânga', 'Hayon stânga', 'Hayon dreapta']);
  assert.deepEqual(saved.bodywork.components[0].codes, ['STOP-LEFT']);
  assert.deepEqual(saved.bodywork.components[0].producerCodes, ['PROD-3']);
  assert.equal(saved.bodywork.components[0].photos.length, 1);
});

test('R11 Față completă asociază din stoc fără duplicare și butonul deschide componenta în detalii', async () => {
  const env = fixture();
  env.values.set('@kow_stock_parts', JSON.stringify([{
    id: 'LAMP-CAT', qrCode: 'LAMP-CAT', category: 'caroserie', subcategory: 'faruri', partName: 'Far stânga asociat',
    price: '250 RON', quantity: 1, location: 'Raft 2',
  }]));
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Adaugă piesă', 'Pressable');
  await openBodywork(screen, 'Față completă');
  await press(screen, 'Far stânga', 'Pressable');
  await press(screen, 'Din stoc', 'Pressable', 1);
  await press(screen, 'Far stânga asociat · LAMP-CAT', 'Pressable');
  const icon = () => screen.root.findAllByType('Pressable').find(node => node.props.accessibilityLabel === 'Far stânga');
  assert.equal(icon().props.accessibilityHint, 'Disponibilă');
  await change(screen, 'Introdu codul QR', 'KOW-1007');
  await press(screen, '✓ Confirmă codul QR', 'Pressable');
  await press(screen, 'Depozit', 'Pressable');
  await press(screen, 'Salvează ansamblul', 'Pressable');
  assert.equal(env.snapshot().stock.length, 2);
  assert.equal(env.snapshot().stock.find(item => item.id === 'LAMP-CAT').assemblyParentId, 'KOW-1007');
  await press(screen, 'Stoc piese', 'Pressable');
  await press(screen, 'Față completă', 'Pressable');
  await press(screen, 'Far stânga', 'Pressable');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node).includes('Ansamblu: Față completă · QR KOW-1007')));
});

test('R12 Față completă păstrează draftul și salvează direct componentele cu toate valorile editabile', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  const YearSelect = env.load('components/YearSelect.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Adaugă piesă', 'Pressable');
  await openBodywork(screen, 'Față completă');
  await change(screen, 'Marcă', 'BMW');
  await change(screen, 'Model', 'E34');
  await change(screen, 'Culoare', 'Rubin');
  await change(screen, 'Cod vopsea', 'R55');
  const year = label => screen.root.findAllByType(YearSelect).at(-2 + Number(label === 'Ani compatibili'));
  await act(async () => year('An fabricație').props.onChange('2005'));
  await act(async () => year('Ani compatibili').props.onChange(['2004', '2005', '2007']));
  await press(screen, 'Aripă față stânga', 'Pressable');
  await press(screen, 'Închide selectorul', 'Pressable');
  await press(screen, 'Aripă față dreapta', 'Pressable');
  const selector = screen.root.findAllByType('Modal').find(node => node.props.transparent);
  await act(async () => selector.props.onRequestClose());
  await press(screen, 'Far dreapta', 'Pressable');
  await press(screen, 'Anulează', 'Pressable');
  for (const label of ['Capotă față', 'Bară față']) {
    await press(screen, label, 'Pressable');
    await press(screen, 'Adaugă piesă nouă', 'Pressable');
    const input = label => screen.root.findAllByType('TextInput').filter(node => node.props.accessibilityLabel === label).at(-1).props.value;
    assert.equal(input('Marcă'), 'BMW');
    assert.equal(input('Model'), 'E34');
    assert.equal(input('Culoare'), 'Rubin');
    assert.equal(input('Cod vopsea'), 'R55');
    assert.equal(year('An fabricație').props.value, '2005');
    assert.deepEqual(year('Ani compatibili').props.value, ['2004', '2005', '2007']);
    if (label === 'Bară față') await change(screen, 'Cod OEM', `OEM ${label}`);
    else assert.equal(screen.root.findAllByType('TextInput').some(node => node.props.accessibilityLabel === 'Cod OEM'), false);
    await press(screen, '✓ Salvează datele și continuă', 'Pressable');
    assert.equal(screen.root.findAllByType('Pressable').find(node => node.props.accessibilityLabel === label).props.accessibilityHint, 'Disponibilă');
    assert.equal(env.snapshot().stock.length, 0);
  }
  await press(screen, 'Far stânga', 'Pressable');
  await press(screen, 'Adaugă piesă nouă', 'Pressable');
  assert.equal(screen.root.findAllByType('TextInput').filter(node => node.props.accessibilityLabel === 'Culoare').length, 1);
  await press(screen, 'Înapoi', 'Pressable', 1);
  await change(screen, 'Introdu codul QR', 'KOW-1008');
  await press(screen, '✓ Confirmă codul QR', 'Pressable');
  await press(screen, 'Depozit', 'Pressable');
  await press(screen, 'Salvează ansamblul', 'Pressable');
  assert.equal(env.snapshot().stock.length, 3);
  assert.equal(env.snapshot().stock.filter(item => item.assemblyParentId === 'KOW-1008').length, 2);
});

test('R12 salvează patru mânere prin ecranele de inventar și cere confirmare înainte de a copia peste detalii', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Adaugă piesă', 'Pressable');
  await openBodywork(screen, 'Mâner exterior');
  for (const position of ['Stânga față', 'Stânga spate', 'Dreapta față', 'Dreapta spate']) {
    await press(screen, position, 'Pressable');
  }
  await change(screen, 'Cod OEM', 'SURSA', 1);
  await change(screen, 'Cod OEM', 'ȚINTA', 2);
  await press(screen, 'Cameră', 'Pressable');
  await press(screen, 'Stânga spate', 'Pressable', 1);
  const conflict = env.alerts.at(-1);
  assert.equal(conflict[0], 'Înlocuiești detaliile mânerului?');
  await act(async () => conflict[2].find(item => item.text === 'Copiază').onPress());
  assert.equal(screen.root.findAllByType('TextInput').filter(node => node.props.accessibilityLabel === 'Cod OEM')[2].props.value, 'SURSA');
  await change(screen, 'Cod OEM', 'EDITAT', 2);
  await press(screen, '✓ Salvează datele și continuă', 'Pressable');
  await change(screen, 'Introdu codul QR', 'KOW-1009');
  await press(screen, '✓ Confirmă codul QR', 'Pressable');
  await change(screen, 'QR · Stânga spate', 'KOW-1010');
  await change(screen, 'QR · Dreapta față', 'KOW-1011');
  await change(screen, 'QR · Dreapta spate', 'KOW-1012');
  await press(screen, 'Depozit', 'Pressable');
  await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
  const stored = env.snapshot().stock;
  assert.equal(stored.length, 4);
  const first = stored.find(item => item.qrCode === 'KOW-1009');
  const second = stored.find(item => item.qrCode === 'KOW-1010');
  assert.equal(first.oemCode, 'SURSA');
  assert.equal(second.oemCode, 'EDITAT');
  assert.deepEqual(first.photos, second.photos);
  assert.equal(first.photos.length, 1);
  assert.ok(second.positionCompatibility.includes('Stânga față'));
});

test('R13 Home golește căutarea prin X și la navigare, iar Stoc restrânge BMW la Caroserie > Faruri', async () => {
  const env = fixture();
  const data = [
    { id: 'BMW-FAR', qrCode: 'BMW-FAR', subcategory: 'faruri', partName: 'Far BMW', carMake: 'BMW', bodywork: { flags: { Facelift: true } } },
    { id: 'BMW-STOP', qrCode: 'BMW-STOP', subcategory: 'stopuri', partName: 'Stop BMW', carMake: 'BMW' },
    ...Array.from({ length: 6 }, (_, index) => ({ id: 'A' + index, partName: 'Aripă ' + index, subcategory: 'aripa_fata', bodywork: { components: [null], compatibilities: [null] } })),
  ].map(item => ({ ...item, category: 'caroserie', quantity: 1 }));
  env.values.set('@kow_stock_parts', JSON.stringify(data));
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await change(screen, 'Caută în stoc…', 'Aripa');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Rezultate (6)'));
  await press(screen, 'Golește căutarea', 'Pressable');
  assert.ok(!screen.root.findAllByType('Text').some(node => text(node) === 'Rezultate (6)'));
  await change(screen, 'Caută în stoc…', 'BMW');
  await press(screen, 'Stoc piese', 'Pressable');
  await change(screen, 'Caută în stoc', 'BMW');
  const hasText = value => screen.root.findAllByType('Text').some(node => text(node) === value);
  assert.ok(hasText('Far BMW') && hasText('Stop BMW'));
  await change(screen, 'Caută în stoc', '');
  await press(screen, 'Categorii în stoc', 'Pressable');
  await press(screen, 'Caroserie și exterior', 'Pressable');
  await press(screen, 'Faruri', 'Pressable');
  await change(screen, 'Caută în stoc', 'BMW', 2);
  assert.ok(hasText('Rezultate: 1'));
  await press(screen, 'Filtre', 'Pressable');
  await press(screen, 'Marcă', 'Pressable');
  await press(screen, 'BMW', 'Pressable');
  await press(screen, 'Aplică', 'Pressable');
  assert.ok(hasText('× Marcă: BMW'));
  await press(screen, 'Filtre', 'Pressable');
  await press(screen, 'Resetează', 'Pressable');
  assert.ok(hasText('× Marcă: BMW'));
  await press(screen, 'Aplică', 'Pressable');
  assert.ok(!hasText('× Marcă: BMW'));
  await act(async () => env.back());
  await act(async () => env.back());
  await act(async () => env.back());
  assert.equal(screen.root.findAllByType('TextInput').find(node => node.props.placeholder === 'Caută în stoc…').props.value, '');
});

test('R13 Vânzări sincronizează gestul cu taburile și păstrează filtrul la revenire', async () => {
  const env = fixture();
  const SalesScreen = env.load('SalesScreen.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(SalesScreen, { sales: [], onOpenSale() {} })); });
  await press(screen, 'Filtre', 'Pressable');
  await press(screen, 'Nume client', 'Pressable');
  await change(screen, 'Nume client', 'Ana');
  await press(screen, 'Aplică', 'Pressable');
  const pager = screen.root.findAllByType('ScrollView').find(node => node.props.pagingEnabled);
  await act(async () => pager.props.onMomentumScrollEnd({ nativeEvent: { contentOffset: { x: 360 } } }));
  const tab = label => screen.root.findAllByType('Pressable').find(node => text(node) === label);
  assert.equal(tab('MAȘINI').props.accessibilityState.selected, true);
  await press(screen, 'LOTURI', 'Pressable');
  assert.equal(tab('LOTURI').props.accessibilityState.selected, true);
  await press(screen, 'VÂNZĂRI', 'Pressable');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === '× Nume client: Ana'));
});

test('R13 fotografiile ansamblului nesalvat pot fi asociate în formularul componentei', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Adaugă piesă', 'Pressable');
  await press(screen, 'Cameră', 'Pressable');
  await openBodywork(screen, 'Față completă');
  for (const component of ['Capotă față', 'Far dreapta']) {
    await press(screen, component, 'Pressable');
    await press(screen, 'Adaugă piesă nouă', 'Pressable');
    await press(screen, 'Asociază fotografii', 'Pressable');
    await press(screen, 'Selectează', 'Pressable');
    await press(screen, 'Confirmă selecția', 'Pressable');
    await press(screen, '✓ Salvează datele și continuă', 'Pressable');
  }
  await change(screen, 'Introdu codul QR', 'KOW-1013');
  await press(screen, '✓ Confirmă codul QR', 'Pressable');
  await press(screen, 'Depozit', 'Pressable');
  await press(screen, 'Salvează ansamblul', 'Pressable');
  const rows = env.snapshot().stock;
  assert.equal(rows.length, 3);
  assert.ok(rows.every(row => row.photos.length === 1 && row.photos[0] === rows[0].photos[0]));
  assert.equal(env.copied.length, 1);
});

test('R13 cardul comercial editează prețul, QR-ul și locația aceleiași componente', async () => {
  const env = fixture();
  const data = [
    { id: 'FRONT13', qrCode: 'FRONT13', partName: 'Față comercială', subcategory: 'fata_completa', ensemble: true, price: '250 RON', location: 'Raft vechi' },
    { id: 'HOOD13', qrCode: 'https://old.test/Capota', partName: 'Capotă comercială', subcategory: 'capota', assemblyParentId: 'FRONT13', assemblySlot: 'hood', price: '', location: 'Raft vechi' },
  ].map(item => ({ ...item, category: 'caroserie', quantity: 1 }));
  env.values.set('@kow_stock_parts', JSON.stringify(data));
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Stoc piese', 'Pressable');
  await press(screen, 'Față comercială', 'Pressable');
  await press(screen, 'Editează', 'Pressable');
  await openBodywork(screen, 'Față completă');
  await press(screen, 'Capotă comercială · Preț necompletat · Raft vechi', 'Pressable');
  await press(screen, 'Scanează QR individual', 'Pressable');
  await act(async () => screen.root.findByType('CameraView').props.onBarcodeScanned({ data: data[1].qrCode }));
  assert.equal(screen.root.findAllByType('CameraView').length, 0);
  assert.equal(screen.root.findAllByType('TextInput').find(node => node.props.accessibilityLabel === 'QR individual').props.value, data[1].qrCode);
  await change(screen, 'Preț individual', '175');
  await change(screen, 'QR individual', 'KOW-1014');
  await press(screen, 'Depozit', 'Pressable', 1);
  await change(screen, 'Raft', '2');
  await change(screen, 'Coloană', 'B');
  await change(screen, 'Nivel', '1');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Total prețuri individuale: 175.00 RON'));
  await press(screen, 'Salvează ansamblul', 'Pressable');
  const rows = env.snapshot().stock;
  assert.equal(rows.length, 2);
  assert.equal(rows.find(item => item.id === 'FRONT13').price, '250 RON');
  const component = rows.find(item => item.id === 'HOOD13');
  assert.equal(component.qrCode, 'KOW-1014');
  assert.equal(component.location, 'Depozit - Raft: 2, Coloană: B, Nivel: 1');
});

test('R14 salvează direct ansamblul și perechea, respinge QR-ul duplicat și păstrează observațiile', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  const label = 'Copiază detaliile la Far stânga';
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Adaugă piesă', 'Pressable');
  await openBodywork(screen, 'Față completă');
  const input = label => screen.root.findAllByType('TextInput').find(node => node.props.accessibilityLabel === label);
  const control = label => screen.root.findAllByType('Pressable').find(node => node.props.accessibilityLabel === label);
  assert.equal(input('Cod OEM'), undefined);
  await change(screen, 'Observații', 'Verificat pe banc');
  await press(screen, 'Salvează ansamblul', 'Pressable');
  assert.equal(env.alerts.at(-1)[0], 'Cod QR');
  assert.equal(input('Observații').props.value, 'Verificat pe banc');
  await press(screen, 'Înapoi', 'Pressable');
  assert.equal(input('Cod OEM'), undefined);
  assert.equal(input('Observații suplimentare').props.value, 'Verificat pe banc');
  await change(screen, 'Observații suplimentare', 'Verificat și fotografiat');
  await openBodywork(screen, 'Față completă');
  assert.equal(input('Observații').props.value, 'Verificat și fotografiat');
  await press(screen, 'Far dreapta', 'Pressable');
  await press(screen, 'Adaugă piesă nouă', 'Pressable');
  assert.equal(control(label).props.accessibilityState.checked, false);
  await press(screen, label, 'Pressable');
  await change(screen, 'Cod OEM', 'ANULAT');
  const child = screen.root.findAllByType('Modal').find(node => node.props.onRequestClose && !node.props.transparent);
  await act(async () => child.props.onRequestClose());
  await act(async () => env.alerts.at(-1)[2].find(button => button.style === 'destructive').onPress());
  assert.equal(control('Far stânga').props.accessibilityHint, 'Lipsește');
  await press(screen, 'Far dreapta', 'Pressable');
  await press(screen, 'Adaugă piesă nouă', 'Pressable');
  assert.equal(control(label).props.accessibilityState.checked, false);
  assert.ok(input('Cod OEM'));
  await change(screen, 'Marcă', 'BMW', 1);
  await change(screen, 'Model', 'E34', 1);
  await change(screen, 'Cod OEM', 'OEMPERECHE');
  await press(screen, 'Sticlă spartă', 'Pressable');
  await press(screen, label, 'Pressable');
  await press(screen, '✓ Salvează datele și continuă', 'Pressable');
  assert.equal(control('Far stânga').props.accessibilityHint, 'Disponibilă');
  assert.equal(control('Far dreapta').props.accessibilityHint, 'Disponibilă');
  assert.equal(env.snapshot().stock.length, 0);
  await press(screen, 'Far dreapta', 'Pressable');
  await act(async () => env.alerts.at(-1)[2].find(button => button.text === 'Editează').onPress());
  assert.equal(control(label), undefined);
  await press(screen, '✓ Salvează datele și continuă', 'Pressable');
  await change(screen, 'Introdu codul QR', 'KOW-1015');
  await press(screen, '✓ Confirmă codul QR', 'Pressable');
  await press(screen, 'Afară', 'Pressable');
  await change(screen, 'Raft', 'W');
  await change(screen, 'Coloană', 'D');
  await change(screen, 'Nivel', 'D');
  await press(screen, 'Far stânga · Preț necompletat · Locație nespecificată', 'Pressable');
  await change(screen, 'QR individual', 'KOW-1015');
  await press(screen, 'Salvează ansamblul', 'Pressable');
  assert.equal(env.alerts.at(-1)[0], 'Salvarea a eșuat');
  assert.match(env.alerts.at(-1)[1], /QR/);
  assert.equal(env.snapshot().stock.length, 0);
  assert.equal(input('Observații').props.value, 'Verificat și fotografiat');
  await change(screen, 'QR individual', 'KOW-1016');
  const submit = control('Salvează ansamblul').props.onPress;
  await act(async () => Promise.all([submit(), submit()]));
  const rows = env.snapshot().stock;
  assert.equal(rows.length, 3);
  assert.equal(rows[0].observations, 'Verificat și fotografiat');
  assert.equal(rows[0].location, 'Afară - Raft: W, Coloană: D, Nivel: D');
  assert.equal(rows.find(row => row.position === 'Dreapta').oemCode, 'OEMPERECHE');
  const other = rows.find(row => row.position === 'Stânga');
  assert.equal(other.carModel, 'E34');
  assert.equal(other.oemCode, undefined);
  assert.equal(other.qrCode, 'KOW-1016');
  assert.equal(other.bodywork.flags['Sticlă spartă'], undefined);
  assert.ok(control('Stoc piese'));
});

test('R14 editarea păstrează moneda GBP, OEM-ul istoric și revine la detaliile actualizate', async () => {
  const env = fixture();
  env.values.set('@kow_stock_parts', JSON.stringify([
    { id: 'GBP-ROOT', qrCode: 'GBP-ROOT', category: 'caroserie', subcategory: 'fata_completa', partName: 'Față GBP',
      location: 'Afară', price: '300 GBP', ensemble: true, oemCode: 'OEM ISTORIC' },
    { id: 'GBP-HOOD', assemblyParentId: 'GBP-ROOT', assemblySlot: 'hood', partName: 'Capotă GBP', price: '45 GBP', location: 'Afară' },
  ]));
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Stoc piese', 'Pressable');
  await press(screen, 'Față GBP', 'Pressable');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Ansamblu incomplet'));
  const history = () => screen.root.findAllByType('Pressable').find(node => node.props.accessibilityLabel?.startsWith('Istoric ansamblu'));
  assert.equal(history().props.accessibilityState.expanded, false);
  await act(async () => history().props.onPress());
  assert.equal(history().props.accessibilityState.expanded, true);
  await press(screen, 'Editează', 'Pressable');
  assert.ok(!screen.root.findAllByType('TextInput').some(node => node.props.accessibilityLabel === 'Cod OEM'));
  await openBodywork(screen, 'Față completă');
  assert.ok(!screen.root.findAllByType('TextInput').some(node => node.props.accessibilityLabel === 'Cod OEM'));
  await press(screen, 'Capotă GBP · 45 GBP · Afară', 'Pressable');
  const buttons = screen.root.findAllByType('Pressable').map(node => node.props.accessibilityLabel);
  assert.equal(buttons.includes('GBP'), false);
  assert.equal(buttons.filter(label => label === 'lei').length, 2);
  assert.equal(buttons.filter(label => label === '€').length, 2);
  await change(screen, 'Preț individual', '47');
  await change(screen, 'Observații', 'Actualizat');
  await press(screen, 'Salvează ansamblul', 'Pressable');
  assert.ok(history());
  const rows = env.snapshot().stock;
  assert.equal(rows[0].price, '300 GBP');
  assert.equal(rows[0].oemCode, 'OEM ISTORIC');
  assert.equal(rows[0].observations, 'Actualizat');
  assert.equal(rows[1].price, '47 GBP');
});

test('R15 deschide și salvează toate cele șase formulare, apoi redeschide tipul memorat', async () => {
  const env = fixture();
  const AddPart = env.load('AddPartScreen.js').default;
  const { hayonTypes } = env.load('config/hayon.js');
  const label = 'Portbagaj / Hayon';
  for (const [index, [id, type]] of Object.entries(hayonTypes).entries()) {
    let saved;
    let screen;
    const save = async part => { saved = JSON.parse(JSON.stringify(part)); };
    await act(async () => { screen = render(React.createElement(AddPart, { goBack() {}, onSavePartToStock: save })); });
    await openBodywork(screen, label);
    const art = screen.root.findAllByType('Image').filter(node => String(node.props.source).includes('/assets/hayon/'));
    assert.equal(art.length, 6);
    assert.ok(art.every(node => node.props.resizeMode === 'contain'));
    await press(screen, type.name, 'Pressable');
    await change(screen, 'Marcă', 'BMW');
    await change(screen, 'Model', 'E34');
    await press(screen, 'Facelift', 'Pressable');
    await press(screen, 'Non-Facelift', 'Pressable');
    if (type.items) await press(screen, type.items[0], 'Pressable');
    if (id === 'independenta') await press(screen, 'Depozit', 'Pressable');
    await press(screen, '✓ Salvează datele și continuă', 'Pressable');
    await change(screen, 'Introdu codul QR', String(5100 + index));
    await press(screen, '✓ Confirmă codul QR', 'Pressable');
    if (id !== 'independenta') await press(screen, 'Depozit', 'Pressable');
    await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
    assert.equal(saved?.hayonType, id, type.name);
    assert.equal(saved.qrCode, 'KOW-' + (5100 + index));
    assert.equal(saved.carModel, 'E34');
    assert.equal(!!saved.ensemble, !!type.slots);
    assert.equal(saved.bodywork.flags.Facelift, true);
    assert.equal(saved.bodywork.flags['Non-Facelift'], true);
    if (type.items) assert.equal(saved.bodywork.components[0].name, type.items[0]);
    await act(async () => screen.update(React.createElement(AddPart, {
      key: 'edit', mode: 'edit', existingPart: saved, goBack() {}, onSavePartToStock: save,
    })));
    assert.ok(screen.root.findAllByType('Text').some(node => text(node) === type.name));
    assert.equal(screen.root.findAllByType('TextInput').find(node => node.props.accessibilityLabel === 'Model').props.value, 'E34');
    await change(screen, 'Model', 'E39');
    await press(screen, '✓ Salvează datele și continuă', 'Pressable');
    await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
    assert.equal(saved.carModel, 'E39');
  }
});

test('R15 setul complet creează două uși distincte și ascunde accesoriile de geam când este cazul', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Adaugă piesă', 'Pressable');
  await openBodywork(screen, 'Portbagaj / Hayon');
  await press(screen, 'Uși spate laterale', 'Pressable');
  await press(screen, 'Geamuri', 'Pressable');
  await press(screen, 'Cu geamuri', 'Pressable');
  await press(screen, 'Set complet', 'Pressable');
  await act(async () => env.alerts.at(-1)[2].find(item => item.text === 'Confirmă').onPress());
  const controls = label => screen.root.findAllByType('Pressable').filter(node => node.props.accessibilityLabel === label);
  const copy = controls('Copiază detaliile la Ușă spate dreapta')[0];
  assert.equal(copy.props.accessibilityState.checked, false);
  assert.equal(controls('Geam ușă').length, 1);
  await press(screen, 'Geam ușă', 'Pressable');
  await change(screen, 'Cod', 'DOOR-L');
  await press(screen, 'Cu geamuri', 'Pressable', 1);
  await press(screen, 'Fără geamuri', 'Pressable');
  assert.equal(controls('Geam ușă').length, 0);
  await press(screen, '✓ Salvează datele și continuă', 'Pressable', 1);
  await press(screen, '✓ Salvează datele și continuă', 'Pressable');
  await change(screen, 'Introdu codul QR', '5210');
  await press(screen, '✓ Confirmă codul QR', 'Pressable');
  await press(screen, 'Depozit', 'Pressable');
  await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
  const stock = env.snapshot().stock;
  assert.equal(stock.length, 3);
  assert.equal(new Set(stock.map(item => item.id)).size, 3);
  const left = stock.find(item => item.hayonSlot === 'usa_stanga');
  const right = stock.find(item => item.hayonSlot === 'usa_dreapta');
  assert.equal(left.oemCode, '');
  assert.deepEqual(left.bodywork.components[0].codes, ['DOOR-L']);
  assert.equal(left.bodywork.fields.Geamuri, 'Fără geamuri');
  assert.equal(left.bodywork.components[0].name, 'Geam ușă');
  assert.equal(right.bodywork.fields.Geamuri, 'Cu geamuri');
  assert.equal(right.oemCode, undefined);
  assert.equal(right.assemblyParentId, 'KOW-5210');
});

test('R15 confirmarea QR normalizează inclusiv scanarea din cameră și galerie în cardul compact', async () => {
  const env = fixture();
  const AddPart = env.load('AddPartScreen.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(AddPart, { goBack() {}, onSavePartToStock() {} })); });
  await openBodywork(screen, 'Față completă');
  await change(screen, 'Introdu codul QR', '000000000');
  await press(screen, '✓ Confirmă codul QR', 'Pressable');
  assert.equal(env.alerts.at(-1)[0], 'Cod QR lipsă');
  await press(screen, 'Scanează cu camera', 'Pressable');
  await act(async () => screen.root.findByType('CameraView').props.onBarcodeScanned({ data: 'KOW-000001' }));
  const qr = () => screen.root.findAllByType('TextInput').find(node => node.props.accessibilityLabel === 'Introdu codul QR');
  assert.equal(qr().props.value, '1');
  assert.equal(qr().props.keyboardType, 'number-pad');
  env.galleryQr('KOW-99999999');
  await press(screen, 'Citește din galerie', 'Pressable');
  assert.equal(qr().props.value, '99999999');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Confirmat'));
  assert.ok(!screen.root.findAllByType('TextInput').some(node => node.props.accessibilityLabel === 'Cod producător'));
  const types = ['Depozit', 'Afară', 'Pe mașină', 'Altă zonă'];
  await press(screen, 'Afară', 'Pressable');
  for (const type of types) {
    const button = screen.root.findAllByType('Pressable').find(node => node.props.accessibilityLabel === type);
    assert.equal(button.props.accessibilityState.selected, type === 'Afară');
  }
});

test('R15 separă drafturile tipurilor de hayon și păstrează inventarul după remontare', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Adaugă piesă', 'Pressable');
  await openBodywork(screen, 'Portbagaj / Hayon');
  await press(screen, 'Hayon cu lunetă independentă', 'Pressable');
  await press(screen, 'Lunetă independentă', 'Pressable');
  await press(screen, 'Adaugă piesă nouă', 'Pressable');
  await press(screen, 'Broască lunetă', 'Pressable');
  await change(screen, 'Cod', 'LUNETA-R15');
  await press(screen, '✓ Salvează datele și continuă', 'Pressable', 1);
  await press(screen, 'Înapoi', 'Pressable');
  await press(screen, 'Hayon divizat orizontal', 'Pressable');
  assert.equal(screen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel?.startsWith('Lunetă independentă ·')), false);
  await press(screen, 'Înapoi', 'Pressable');
  await press(screen, 'Hayon cu lunetă independentă', 'Pressable');
  assert.ok(screen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel?.startsWith('Lunetă independentă ·')));
  await press(screen, 'Depozit', 'Pressable');
  await press(screen, '✓ Salvează datele și continuă', 'Pressable');
  await change(screen, 'Introdu codul QR', '5230');
  await press(screen, '✓ Confirmă codul QR', 'Pressable');
  await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
  await act(async () => screen.update(React.createElement(App, { key: 'restart' })));
  await change(screen, 'Caută în stoc…', 'LUNETA-R15');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Lunetă independentă'));
  assert.equal(env.snapshot().stock.find(item => item.bodywork?.components?.some(row => row.codes?.includes('LUNETA-R15'))).assemblyParentId, 'KOW-5230');
});

test('R15 redenumește Trim, păstrează ID-ul vechi și memorează un tip personalizat', async () => {
  const env = fixture();
  const AddPart = env.load('AddPartScreen.js').default;
  const legacy = { id: 'legacy', qrCode: 'https://old.test/Trim', partName: 'Element vechi',
    category: 'caroserie', subcategory: 'custom_456', subcategoryName: 'Trim', price: '50 RON', location: 'Raft vechi' };
  let saved;
  let screen;
  await act(async () => { screen = render(React.createElement(AddPart, {
    mode: 'edit', existingPart: legacy, goBack() {}, onSavePartToStock: async part => { saved = part; },
  })); });
  await press(screen, 'Adaugă tip caroserie', 'Pressable');
  await change(screen, 'Tip nou', 'Capac personalizat');
  await press(screen, 'Salvează tipul', 'Pressable');
  await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
  assert.equal(saved.bodyworkType, 'Capac personalizat');
  assert.equal(saved.qrCode, legacy.qrCode);
  assert.equal(saved.subcategory, legacy.subcategory);
  assert.equal(saved.subcategoryName, 'Alte elemente caroserie');
  await act(async () => screen.update(React.createElement(AddPart, { key: 'new', goBack() {} })));
  await openBodywork(screen, 'Alte elemente caroserie');
  await press(screen, 'Capac personalizat', 'Pressable');
  assert.ok(screen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Bare longitudinale plafon (nări)'));
});

test('R20 Motor gol se deschide din catalog, salvează în EUR și reapare la căutarea din Home', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Adaugă piesă', 'Pressable');
  await press(screen, 'Motor și anexe', 'Pressable');
  await press(screen, 'Anexe motor', 'Pressable');
  await press(screen, 'Injecție', 'Pressable');
  assert.ok(screen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Pompă tandem'));
  await press(screen, 'Înapoi', 'Pressable');
  await press(screen, 'Înapoi', 'Pressable');
  await press(screen, 'Motor', 'Pressable');
  await press(screen, 'Motor gol', 'Pressable');
  await press(screen, '✓ Salvează datele și continuă', 'Pressable');
  await change(screen, 'KM', '157000');
  await press(screen, '€', 'Pressable');
  await change(screen, 'Preț de vânzare (EUR)', '850');
  await change(screen, 'Introdu codul QR', '6241');
  await press(screen, '✓ Confirmă codul QR', 'Pressable');
  await press(screen, 'Depozit', 'Pressable');
  await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
  const data = env.snapshot();
  assert.equal(data.stock.find(row => row.id === 'KOW-6241').price, '850 EUR');
  assert.equal(data.stock.find(row => row.id === 'KOW-6241').km, '157000');
  assert.equal(data.stock.filter(row => row.assemblyParentId === 'KOW-6241' && row.engineImplicit).length, 2);
  await act(async () => screen.update(React.createElement(App, { key: 'r20-restart' })));
  await change(screen, 'Caută în stoc…', '157000');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Motor gol'));
});

test('R19–R20 afișează pictogramele locale pentru Motor și toate anexele, fără decupare', async () => {
  const env = fixture();
  const Catalog = env.load('components/EngineCatalog.js').default;
  const { engineTree } = env.load('config/engineCatalog.js');
  const [motor, annexes] = engineTree;
  const counts = [2, 7, 7, 7, 16, 13, 15, 4, 3, 5];
  for (const [index, node] of [undefined, motor, annexes, ...annexes.children].entries()) {
    let screen;
    await act(async () => { screen = render(React.createElement(Catalog, { embedded: true, node })); });
    const images = screen.root.findAllByType('Image');
    assert.equal(images.length, counts[index], node?.name);
    assert.ok(images.every(image => image.props.resizeMode === 'contain'));
    const sources = images.map(image => image.props.source);
    assert.equal(new Set(sources).size, sources.length, node?.name);
    assert.ok(sources.every(source => source.startsWith(index <= 1 ? '../assets/motor/' : '../assets/anexe_motor/')));
    if (node === motor) {
      assert.deepEqual(sources, ['motor_complet', 'motor_gol', 'bloc_motor', 'chiulasa', 'baie_ulei', 'capac_culbutori', 'distributie']
        .map(id => `../assets/motor/${id}.png`));
    }
    await act(async () => screen.unmount());
  }
});

test('R21 upgrade: AddPart opens the complete engine tree in one tap despite legacy duplicate and archived root', async () => {
  const env = fixture();
  env.values.set('@kow_catalog_categories', JSON.stringify([{ value: 'Motor și anexe' }, { value: 'Motor si anexe' }]));
  env.values.set('@kow_caroserie_subcategorii_custom:motor si anexe', JSON.stringify([{ id: 'custom_pump_1', name: 'Anexă personalizată' }]));
  env.values.set('@kow_categories_admin', JSON.stringify([
    { id: 'custom:legacy-engine', parent: null, name: 'Motor și anexe' },
    { id: 'motor', parent: null, name: 'Motor și anexe', archived: true },
  ]));
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Adaugă piesă', 'Pressable');
  const rootTiles = screen.root.findAllByType('Pressable').filter(node => node.props.accessibilityLabel === 'Motor și anexe');
  assert.equal(rootTiles.length, 1);
  await press(screen, 'Motor și anexe', 'Pressable');
  assert.ok(screen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Anexă personalizată'));
  await press(screen, 'Anexe motor', 'Pressable');
  await press(screen, 'Injecție', 'Pressable');
  assert.ok(screen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Pompă tandem'));
  await press(screen, 'Înapoi', 'Pressable');
  await press(screen, 'Înapoi', 'Pressable');
  await press(screen, 'Motor', 'Pressable');
  await press(screen, 'Motor gol', 'Pressable');
  assert.ok(screen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel === '✓ Salvează datele și continuă'));
});

test('R21 upgrade: Stock finds a legacy-engine part in its canonical leaf, without changing its QR', async () => {
  const env = fixture();
  env.values.set('@kow_categories_admin', JSON.stringify([{ id: 'custom:legacy-engine', parent: null, name: 'Motor și anexe' }]));
  env.values.set('@kow_stock_parts', JSON.stringify([{
    id: 'PUMP21', qrCode: 'KOW-671', partName: 'Pompa tandem de test', category: 'custom:legacy-engine',
    categoryName: 'Motor și anexe', subcategory: 'pompa_tandem', subcategoryName: 'Pompă tandem',
    quantity: 1, price: '125 RON',
  }]));
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Stoc piese', 'Pressable');
  await press(screen, 'Categorii în stoc', 'Pressable');
  await press(screen, 'Motor și anexe', 'Pressable');
  await press(screen, 'Anexe motor', 'Pressable');
  await press(screen, 'Injecție', 'Pressable');
  await press(screen, 'Pompă tandem', 'Pressable');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Pompa tandem de test'));
  const [part] = env.snapshot().stock;
  assert.equal(part.category, 'motor');
  assert.equal(part.qrCode, 'KOW-671');
  assert.equal(part.id, 'PUMP21');
  assert.equal(part.quantity, 1);
});

test('R21 Categories and settings expose the engine tree without existing stock', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Categorii', 'Pressable');
  await press(screen, 'Motor și anexe', 'Pressable');
  await press(screen, 'Motor', 'Pressable');
  await press(screen, 'Distribuție și anexe', 'Pressable');
  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Distribuție și anexe'));
  const AdminCategories = env.load('components/AdminCategories.js').default;
  let adminScreen;
  await act(async () => { adminScreen = render(React.createElement(AdminCategories, {
    stock: [], historical: [], overrides: [], save: async () => {}, mutate: async () => {},
  })); });
  await press(adminScreen, 'Motor și anexe', 'Pressable');
  await press(adminScreen, 'Anexe motor', 'Pressable');
  await press(adminScreen, 'Injecție', 'Pressable');
  await press(adminScreen, 'Pompă tandem', 'Pressable');
  assert.ok(adminScreen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Salvează categoria'));
});

test('R21 restore R20 și două reporniri păstrează inventarul SQLite, QR și setările personalizate', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  const Settings = env.load('components/AdminSettings.js').default;
  const { encodeBackup, decodeBackup } = env.load('domain/portableBackup.js');
  const root = { id: 'motor-old', qrCode: 'KOW-771', partName: 'Motor gol de test', category: 'motor_si_anexe',
    categoryName: 'Motor și anexe', subcategory: 'motor_gol', quantity: 1, price: '320 RON', ensemble: true };
  const child = { id: 'core-old', partName: 'Bloc', category: 'motor_si_anexe', categoryName: 'Motor și anexe',
    subcategory: 'bloc_motor', assemblyParentId: root.id, assemblySlot: 'motor-bloc', quantity: 1 };
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Setări', 'Pressable');
  const original = { inventory: { ...env.snapshot(), stock: [root, child], usedQr: [root.qrCode], lastPart: root,
    returnAudit: [{ id: 'retur-old', originalPart: child, total: 45 }] }, settings: {
    '@kow_caroserie_subcategorii_motor-si-anexe': [{ id: 'custom_r20', name: 'Motor personalizat' }],
    '@kow_caroserie_subcategorii_custom:motor electric': [{ id: 'custom_ev', name: 'Motor electric' }],
    '@kow_form_schema': [{ id: 'r20-field', category: 'motor_si_anexe', subcategory: 'motor_gol',
      label: 'Detaliu istoric', type: 'text', options: [] }],
  } };
  const restored = decodeBackup(encodeBackup(original, {})).data;
  await act(async () => screen.root.findByType(Settings).props.restore(restored));
  const migrated = env.snapshot();
  assert.deepEqual(migrated.stock[0], { ...root, category: 'motor' });
  assert.deepEqual(migrated.stock[1], { ...child, category: 'motor' });
  assert.equal(migrated.returnAudit[0].originalPart.assemblyParentId, root.id);
  assert.deepEqual(migrated.usedQr, [root.qrCode]);
  const categoriesKey = '@kow_categories_admin';
  const categories = env.values.get(categoriesKey);
  assert.deepEqual(JSON.parse(categories).map(row => row.id), ['custom_r20']);
  assert.equal(JSON.parse(env.values.get('@kow_form_schema'))[0].category, 'motor');
  for (const key of ['restart-1', 'restart-2']) {
    await act(async () => screen.update(React.createElement(App, { key })));
    assert.deepEqual(env.snapshot(), migrated);
    assert.equal(env.values.get(categoriesKey), categories);
  }
  assert.ok(env.values.has('@kow_caroserie_subcategorii_motor-si-anexe'));
  assert.ok(env.values.has('@kow_caroserie_subcategorii_custom:motor electric'));
  await act(async () => screen.unmount());
});

test('R21 Configurare formulare salvează o rubrică doar pentru Pompă tandem', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Setări', 'Pressable');
  await press(screen, 'Configurare formulare', 'Pressable');
  await press(screen, 'Adaugă rubrică sau bifă', 'Pressable');
  await change(screen, 'Denumire rubrică', 'Verificare tandem');
  for (const label of ['Motor și anexe', 'Anexe motor', 'Injecție', 'Pompă tandem', 'Salvează rubrica']) {
    await press(screen, label, 'Pressable');
  }
  assert.equal(JSON.parse(env.values.get('@kow_form_schema'))[0].subcategory, 'pompa_tandem');
  await act(async () => screen.update(React.createElement(App, { key: 'form-restart' })));
  await press(screen, 'Adaugă piesă', 'Pressable');
  for (const label of ['Motor și anexe', 'Anexe motor', 'Injecție', 'Pompă tandem']) await press(screen, label, 'Pressable');
  await change(screen, 'Verificare tandem', 'Test valid');
  await press(screen, 'Înapoi', 'Pressable');
  await press(screen, 'Injector', 'Pressable');
  assert.ok(!screen.root.findAllByType('TextInput').some(node => node.props.accessibilityLabel === 'Verificare tandem'));
  await act(async () => screen.unmount());
});

test('R21 stoc gol: AddPart deschide toate cele șapte formulare Motor și Turbosuflantă', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  const { engineMain } = env.load('config/engineCatalog.js');
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  for (const label of ['Adaugă piesă', 'Motor și anexe', 'Motor']) await press(screen, label, 'Pressable');
  for (const row of engineMain) {
    await press(screen, row.name, 'Pressable');
    assert.ok(screen.root.findAllByType('Pressable').some(node =>
      node.props.accessibilityLabel === '✓ Salvează datele și continuă'), row.name);
    await press(screen, 'Înapoi', 'Pressable');
  }
  for (const label of ['Înapoi', 'Anexe motor', 'Admisie și evacuare', 'Turbosuflantă']) await press(screen, label, 'Pressable');
  assert.ok(screen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Configurație turbo'));
  assert.equal(env.snapshot().stock.length, 0);
  await act(async () => screen.unmount());
});

test('R22 Motor complet adaugă Injector și Pompă tandem în aceeași pagină și păstrează detaliile', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  for (const label of ['Adaugă piesă', 'Motor și anexe', 'Motor', 'Motor complet']) await press(screen, label, 'Pressable');
  await change(screen, 'Cod motor original', 'N47');
  await change(screen, 'Cod motor compatibil', ' b47 ');
  await press(screen, 'Adaugă cod motor compatibil', 'Pressable');
  await press(screen, 'Injecție', 'Pressable');
  await press(screen, 'Injector', 'Pressable');
  await press(screen, 'Pompă tandem', 'Pressable');
  await press(screen, 'Adaugă piesele', 'Pressable');
  await change(screen, 'Cod OEM', 'INJ-1');
  await change(screen, 'Cod QR componentă', '7301');
  await press(screen, 'Confirmă detaliile', 'Pressable');
  await press(screen, 'Admisie și evacuare', 'Pressable');
  await press(screen, 'Injecție', 'Pressable');
  await press(screen, 'Injector', 'Pressable', 1);
  const code = screen.root.findAllByType('TextInput').find(node => node.props.accessibilityLabel === 'Cod OEM');
  assert.equal(code.props.value, 'INJ-1');
  assert.ok(!screen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Adaugă categorie'));
  assert.equal(env.snapshot().stock.length, 0);
  await press(screen, '✓ Salvează datele și continuă', 'Pressable');
  await change(screen, 'Introdu codul QR', '7300');
  await press(screen, '✓ Confirmă codul QR', 'Pressable');
  await press(screen, 'Depozit', 'Pressable');
  await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
  const stock = env.snapshot().stock;
  const injector = stock.find(row => row.assemblySlot === 'anexa-injector');
  assert.equal(injector.qrCode, 'KOW-7301');
  assert.equal(injector.oemCode, 'INJ-1');
  assert.equal(injector.engineCode, 'N47');
  assert.deepEqual(stock.find(row => row.id === 'KOW-7300').compatibleEngineCodes, ['B47']);
  assert.deepEqual(injector.compatibleEngineCodes, ['B47']);
  assert.equal(stock.filter(row => row.assemblySlot === 'anexa-pompa_tandem').length, 1);
  await act(async () => screen.unmount());
});

test('R22 semibăile își păstrează ID-ul și QR-ul vechi când se editează inline', async () => {
  const oil = { id: 'KOW-7420', qrCode: 'KOW-7420', category: 'motor', subcategory: 'baie_ulei',
    partName: 'Baie test', ensemble: true, locationType: 'Depozit', location: 'Depozit', quantity: 1,
    bodywork: { id: 'baie_ulei', flags: { 'Din două bucăți': true } } };
  const top = { id: 'semibaie-veche', qrCode: 'KOW-7421', category: 'motor', subcategory: 'baie_ulei',
    partName: 'Semibaie superioară', assemblySlot: 'baie-sus', assemblyParentId: oil.id, quantity: 1, engineLeaf: true };
  const env = fixture({ version: 1, stock: [oil, top], drafts: [], sales: [], usedQr: [oil.qrCode, top.qrCode] });
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  await press(screen, 'Stoc piese', 'Pressable');
  await press(screen, 'Baie test', 'Pressable');
  await press(screen, 'Editează', 'Pressable');
  await press(screen, 'Semibaie superioară · Inclus', 'Pressable');
  await change(screen, 'Cod OEM', 'OIL-TOP', 1);
  await press(screen, 'Confirmă detaliile', 'Pressable');
  await press(screen, 'Semibaie inferioară', 'Pressable');
  await change(screen, 'Cod OEM', 'OIL-BOTTOM', 1);
  await press(screen, 'Confirmă detaliile', 'Pressable');
  await press(screen, '✓ Salvează datele și continuă', 'Pressable');
  await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
  const stock = env.snapshot().stock;
  assert.equal(stock.find(row => row.id === top.id).oemCode, 'OIL-TOP');
  assert.equal(stock.find(row => row.id === top.id).qrCode, top.qrCode);
  assert.equal(stock.find(row => row.assemblySlot === 'baie-jos').oemCode, 'OIL-BOTTOM');
  assert.equal(stock.length, 3);
  await act(async () => screen.unmount());
});

test('R22 Motor V are părți distincte și copia tehnică exclude QR', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  for (const label of ['Adaugă piesă', 'Motor și anexe', 'Motor', 'Chiulasă și anexe', 'Motor V', 'Electrovalve VANOS/VVT', 'Stânga']) {
    await press(screen, label, 'Pressable');
  }
  await change(screen, 'Cod OEM', 'VALVE-L', 1);
  await change(screen, 'Cod QR componentă', '7521');
  await press(screen, 'Confirmă detaliile', 'Pressable');
  await press(screen, 'Dreapta', 'Pressable');
  await press(screen, 'Copiază detaliile tehnice din Stânga', 'Pressable');
  const inputs = screen.root.findAllByType('TextInput');
  assert.equal(inputs.find(node => node.props.accessibilityLabel === 'Cod QR componentă').props.value, '');
  assert.equal(inputs.filter(node => node.props.accessibilityLabel === 'Cod OEM').at(-1).props.value, 'VALVE-L');
  await change(screen, 'Cod OEM', 'VALVE-R', 1);
  await press(screen, 'Confirmă detaliile', 'Pressable');
  await press(screen, '✓ Salvează datele și continuă', 'Pressable');
  await change(screen, 'Introdu codul QR', '7520');
  await press(screen, '✓ Confirmă codul QR', 'Pressable');
  await press(screen, 'Depozit', 'Pressable');
  await press(screen, '✓ Salvează piesa în stoc', 'Pressable');
  const stock = env.snapshot().stock.filter(row => row.assemblyParentId === 'KOW-7520');
  assert.deepEqual(stock.map(row => [row.position, row.oemCode, row.qrCode]), [
    ['Stânga', 'VALVE-L', 'KOW-7521'], ['Dreapta', 'VALVE-R', ''],
  ]);
  await act(async () => screen.unmount());
});


test('R23 codurile memorate sunt sugerate în ambele sensuri și se adaugă numai după confirmare', async () => {
  const env = fixture();
  const { EngineCodeFields } = env.load('components/EngineIdentificationFields.js');
  const { EngineCompatibilityContext } = env.load('components/EngineCompatibilitySuggestions.js');
  const { rememberEngineCompatibility } = env.load('domain/engineCompatibilityMemory.js');
  const memory = rememberEngineCompatibility([], [{ engineCode: 'BMR', compatibleEngineCodes: ['BKP', 'BKD'] }]);
  let observed;
  function Form() {
    const [data, setData] = React.useState({ engineCode: '', compatibleEngineCodes: [] });
    observed = data;
    return React.createElement(EngineCompatibilityContext.Provider, { value: memory },
      React.createElement(EngineCodeFields, { data, onChange: patch => setData(current => ({ ...current, ...patch })) }));
  }
  let screen;
  await act(async () => { screen = render(React.createElement(Form)); });
  await change(screen, 'Cod motor original', 'bkd');
  assert.deepEqual(observed.compatibleEngineCodes, []);
  await press(screen, 'Compatibilitate sugerată BKP', 'Pressable');
  await press(screen, 'Adaugă selectate', 'Pressable');
  assert.deepEqual(observed.compatibleEngineCodes, ['BMR']);
  assert.equal(observed.engineCode, 'bkd');
  await change(screen, 'Cod motor original', 'BKP');
  await press(screen, 'Nu acum', 'Pressable');
  assert.deepEqual(observed.compatibleEngineCodes, ['BMR']);
  assert.ok(!screen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Adaugă selectate'));
});

test('R23 identificarea Motor păstrează bifele, codurile și perechile cu ani în același card la lățime simulată de 320 dp', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  const { FormCard } = env.load('components/SpecialFormFields.js');
  const { engineGroups } = env.load('config/engineCatalog.js');
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  for (const label of ['Adaugă piesă', 'Motor și anexe', 'Motor', 'Motor complet']) await press(screen, label, 'Pressable');
  await change(screen, 'Cod motor original', 'BMR');
  for (let index = 0; index < 12; index++) {
    await change(screen, 'Cod motor compatibil', 'TEST' + index);
    await press(screen, 'Adaugă cod motor compatibil', 'Pressable');
  }
  await press(screen, 'Adaugă asociere de compatibilitate', 'Pressable');
  await change(screen, 'Marcă', 'Audi', 1);
  await change(screen, 'Model', 'A3', 1);
  const YearSelect = env.load('components/YearSelect.js').default;
  await act(async () => screen.root.findAllByType(YearSelect).find(node => node.props.label === 'Ani compatibili ai vehiculului')
    .props.onChange(['2005', '2008']));
  const idCard = screen.root.findAllByType(FormCard).find(node => node.props.title === 'Identificare motor complet');
  const surface = idCard.findAllByType('View').find(node => typeof node.props.onLayout === 'function');
  await act(async () => surface.props.onLayout({ nativeEvent: { layout: { width: 320, height: 980 } } }));
  assert.equal(idCard.findAllByType('Svg').find(node => node.props.width === 320).props.width, 320);
  assert.equal(idCard.findAllByType('Svg').find(node => node.props.width === 320).props.height, 980);
  assert.ok(idCard.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Capac culbutori'));
  assert.ok(idCard.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Baie ulei'));
  assert.equal(idCard.findAllByType('Pressable').filter(node => node.props.accessibilityLabel?.startsWith('Elimină codul TEST')).length, 12);
  for (const group of engineGroups) {
    const button = screen.root.findAllByType('Pressable').find(node => node.props.accessibilityLabel === group.name);
    assert.ok(button.findByType('Image'));
    assert.ok(button.findAllByType('Text').some(node => text(node) === group.name));
    assert.ok(button.findAllByType('Text').some(node => text(node) === '0 buc.'));
  }
  await act(async () => screen.unmount());
});

test('R23 anexele își schimbă starea pe exemplar, iar admisia afișează numai piesele principale', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  const { Button } = env.load('components/Chrome.js');
  const { theme } = env.load('config/theme.js');
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  for (const label of ['Adaugă piesă', 'Motor și anexe', 'Motor', 'Motor complet', 'Admisie și evacuare']) await press(screen, label, 'Pressable');
  const labeled = label => screen.root.findAllByType('Pressable').filter(node => node.props.accessibilityLabel === label);
  assert.equal(labeled('Actuator turbină').length, 0);
  assert.equal(labeled('Supapă DISA').length, 0);
  assert.equal(labeled('Turbosuflantă').length, 1);
  for (const label of ['Turbosuflantă', 'Adaugă piesa']) await press(screen, label, 'Pressable');
  assert.equal(labeled('Actuator turbină').length, 1);
  for (const label of ['Injecție', 'Pompă injecție / înaltă presiune', 'Adaugă piesa']) await press(screen, label, 'Pressable');
  const entry = () => screen.root.findAllByType(Button).find(node => node.props.title === 'Pompă injecție / înaltă presiune');
  assert.equal(entry().props.color, theme.ruby);
  assert.equal(labeled('Pompă').length, 0);
  assert.equal(labeled('Regulator debit').length, 1);
  assert.equal(labeled('Regulator presiune').length, 1);
  assert.equal(labeled('Depozit').length, 0);
  await press(screen, 'Confirmă detaliile', 'Pressable');
  assert.equal(entry().props.color, theme.success);
  await press(screen, 'Pompă injecție / înaltă presiune', 'Pressable', 1);
  await change(screen, 'Preț individual', '120');
  await press(screen, 'Pompă injecție / înaltă presiune', 'Pressable', 1);
  assert.equal(entry().props.color, theme.ruby);
  await act(async () => screen.unmount());
});

test('R23 două exemplare nu pot fi confirmate cu același QR', async () => {
  const env = fixture();
  const App = env.load('App.js').default;
  let screen;
  await act(async () => { screen = render(React.createElement(App)); });
  for (const label of ['Adaugă piesă', 'Motor și anexe', 'Motor', 'Motor complet', 'Injecție', 'Injector', 'Adaugă piesa']) {
    await press(screen, label, 'Pressable');
  }
  await change(screen, 'Cod QR componentă', '8323');
  await press(screen, 'Confirmă detaliile', 'Pressable');
  for (const label of ['Injector', 'Adaugă piesa']) await press(screen, label, 'Pressable');
  await change(screen, 'Cod QR componentă', '8323');
  await press(screen, 'Confirmă detaliile', 'Pressable');
  assert.equal(env.alerts.at(-1)[0], 'QR invalid sau duplicat');
  assert.ok(screen.root.findAllByType('TextInput').some(node => node.props.accessibilityLabel === 'Cod QR componentă'));
  assert.equal(env.snapshot().stock.length, 0);
  await act(async () => screen.unmount());
});
