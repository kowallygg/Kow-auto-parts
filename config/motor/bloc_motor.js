import { group, oilPump, timingCover } from './shared.js';

export default { id: 'bloc_motor',
    groups: [group('Bloc și anexe', [
      'Bloc motor', 'Vibrochen', 'Piston', 'Bielă', 'Capac lagăre vibrochen',
      'Bedplate', 'Arbori de echilibrare', oilPump('Pompă ulei cu balansieri'), timingCover,
      'Ansamblu distribuție', oilPump('Pompă ulei'),
    ])], extras: true,
  };
