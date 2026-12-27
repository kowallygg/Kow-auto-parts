import { group } from './shared.js';

export default { id: 'baie_ulei',
    attributes: ['Din două bucăți'],
    fields: [{ name: 'Tracțiune', options: ['Față', 'Spate', '4x4'] }],
    groups: [group('Dotări', ['Senzor nivel ulei'])],
  };
