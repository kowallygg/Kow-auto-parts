import { split, group } from '../../shared.js';

export default { id: 'pompa_injectie', groups: [group('Componente disponibile', split('Pompă|Regulator debit|Regulator presiune'))] };
