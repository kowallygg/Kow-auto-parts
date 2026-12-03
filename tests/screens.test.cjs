const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const babel = require('@babel/core');
const React = require('react');
const { act, create } = require('react-test-renderer');

const root = path.dirname(__dirname);
const native = new Proxy({
  Alert: { alert() {} },
  StyleSheet: { create: styles => styles },
  TurboModuleRegistry: { get: () => null },
  StatusBar: 'StatusBar',
}, { get: (target, key) => target[key] || key });

function fixture() {
  const values = new Map();
  let payload = null;
  const copied = [];
  const alerts = [];
  const temporaryPhoto = 'file:///cache/camera.jpg';
  let permission = true;
  const modules = new Map();
  const storage = {
    getItem: async key => values.get(key) ?? null,
    setItem: async (key, value) => { values.set(key, value); },
  };
  const external = {
    react: React,
    'react-native': new Proxy({ Alert: { alert: (...args) => alerts.push(args) } }, { get: (target, key) => target[key] || native[key] }),
    'react-native-svg': { __esModule: true, default: 'Svg', Path: 'Path' },
    '@react-native-async-storage/async-storage': storage,
    'expo-sqlite': {
      openDatabaseAsync: async () => ({
        execAsync: async () => {},
        getFirstAsync: async () => ({ payload }),
        runAsync: async (_query, value) => { payload = value; },
      }),
    },
    'expo-camera': {},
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
      const target = path.resolve(path.dirname(filename), id);
      return load(target.endsWith('.js') ? target : target + '.js');
    };
    vm.runInThisContext(`(function(require,module,exports) { ${compiled}\n })`, { filename })(localRequire, module, module.exports);
    return module.exports;
  }
  return { load: file => load(path.join(root, file)), values, snapshot: () => JSON.parse(payload),
    copied, alerts, denyPhotos: () => { permission = false; } };
}

function text(node) {
  return typeof node === 'string' ? node : (node?.children || []).map(text).join('');
}
function press(screen, label, type, occurrence = 0) {
  const choices = screen.root.findAll(node => typeof node.type === 'string' &&
    (!type || node.type === type) && typeof node.props.onPress === 'function' &&
    (node.props.title === label || node.props.accessibilityLabel === label || text(node) === label));
  assert.ok(choices[occurrence], `Control absent: ${label}`);
  return act(async () => { await choices[occurrence].props.onPress(); });
}
function change(screen, label, value, occurrence = 0) {
  const matches = screen.root.findAllByType('TextInput').filter(node =>
    node.props.accessibilityLabel === label || node.props.placeholder === label);
  assert.ok(matches[occurrence], `Input absent: ${label}`);
  return act(async () => matches[occurrence].props.onChangeText(value));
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
  await act(async () => { screen = create(React.createElement(App)); });
  await press(screen, 'Stoc piese', 'TouchableOpacity');
  await press(screen, 'Bară față BMW', 'TouchableOpacity');
  await press(screen, 'Editează', 'Button');
  await change(screen, 'Descriere defect', 'Zgârietură');
  await press(screen, '✓ Salvează piesa în stoc', 'TouchableOpacity');
  assert.equal(env.snapshot().stock[0].defectDetails, 'Zgârietură');

  await press(screen, 'Vinde piesa', 'TouchableOpacity');
  await press(screen, 'Gol', 'Pressable');
  await change(screen, 'Preț efectiv pe bucată (RON)', '91,50');
  await change(screen, 'Client', 'Client Test');
  await change(screen, 'Telefon client', '0700000000');
  await press(screen, 'Confirmă vânzarea', 'Button');
  assert.equal(env.snapshot().stock[0].quantity, 0);
  assert.equal(env.snapshot().sales[0].total, 91.5);
  assert.deepEqual(env.snapshot().drafts[0].photos, ['file:///main.jpg']);
  await press(screen, '‹ Înapoi', 'TouchableOpacity');
  await press(screen, '‹ Înapoi', 'TouchableOpacity');
  await press(screen, 'De postat (1)', 'TouchableOpacity');
  await press(screen, 'Editează ciorna', 'Button');
  await change(screen, 'Introdu codul QR', 'https://example.test/Foto/aB');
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
  await act(async () => { screen = create(React.createElement(Wrapper)); });
  assert.equal(screen.root.findAllByType('Pressable').filter(node => node.props.accessibilityRole === 'checkbox').length, 53);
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
  await act(async () => { screen = create(React.createElement(Wrapper)); });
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
  await act(async () => { screen = create(React.createElement(App)); });
  await press(screen, 'Loturi', 'TouchableOpacity');
  const lot = screen.root.findAllByType('TouchableOpacity').find(node => text(node).startsWith('Lot test ›'));
  assert.ok(lot);
  await act(async () => lot.props.onPress());
  await press(screen, 'Editează lotul', 'TouchableOpacity');
  await press(screen, 'Galerie', 'Button');
  assert.equal(env.copied.length, 2);
  await press(screen, 'Șterge', 'Button', 1);
  await press(screen, 'Salvează lotul', 'TouchableOpacity');
  const savedLot = JSON.parse(env.values.get('@kow_lots'))[0];
  assert.deepEqual(savedLot.photos, [env.copied[0].to]);
  await press(screen, 'MAȘINI (1)', 'TouchableOpacity');
  const car = screen.root.findAllByType('TouchableOpacity').find(node => text(node).startsWith('BMW E46 ›'));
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
