import { split, group } from '../../shared.js';

export default { id: 'pompa_injectie', historicalEquipment: ['Pompă'], groups: [group('Componente disponibile', split('Regulator debit|Regulator presiune'))] };
