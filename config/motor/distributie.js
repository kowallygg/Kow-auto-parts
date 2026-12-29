import { group, distribution, timingCover } from './shared.js';

export default { id: 'distributie', groups: [group('Distribuție și anexe', distribution.map(name => name === timingCover.name ? timingCover : name))], extras: true };
