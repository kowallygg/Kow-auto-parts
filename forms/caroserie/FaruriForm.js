import React from 'react';
import BodyworkFields from './BodyworkFields';
import { lightFields, lightMakers } from './lights';

export const schema = {
  id: 'faruri', facelift: true, extras: true, setComplete: true, oemFlag: true,
  fields: lightFields('far', lightMakers, [
    'Halogen', 'Halogen cu lupă', 'Xenon cu lupă', 'Bi-Xenon', 'Xenon adaptiv (AFS)', 'Bi-Xenon adaptiv (AFS)',
    'LED cu lupă', 'Bi-LED', 'Full LED', 'Adaptive LED', 'Matrix LED', 'HD Matrix LED', 'Digital Matrix LED (DMD)',
    'Pixel LED / Micro-LED', 'MultiBeam LED', 'LED + Laser', 'Matrix LED + Laser', 'Laser',
  ]),
  attributes: [
    'Far adaptiv (AFS)', 'Iluminare în viraje (Cornering)', 'Reglaj automat pe înălțime', 'Reglaj dinamic pe înălțime',
    'Lumini de zi cu bec (DRL)', 'Lumini de zi LED (DRL)', 'Lumini de poziție LED', 'Semnalizare LED',
    'Semnalizare dinamică', 'Angel Eyes', 'Animație la pornire / oprire', 'Proiector ceață integrat', 'Side Marker',
    'Interior negru', 'Interior cromat', 'Interior cu elemente albastre', 'Volan stânga (LHD)', 'Volan dreapta (RHD)',
    'Versiune SUA', 'Versiune Europa', 'Mod turist – adaptare circulație stânga/dreapta', 'Fază lungă adaptivă fără orbire (ADB)',
  ],
  defects: ['Prinderi rupte', 'Prinderi reparate', 'Sticlă spartă', 'Sticlă zgâriată', 'Sticlă mătuită',
    'Carcasă fisurată', 'Condens / Infiltrații'],
  groups: [
    { title: 'Electronică și module', items: ['Droser / Balast Xenon', 'Aprinzător Xenon (Igniter)', 'Modul comandă LED',
      'Modul lumini de zi (DRL)', 'Modul semnalizare LED', 'Modul Angel Eyes', 'Modul adaptiv (AFS)', 'Modul Matrix LED',
      'Modul Digital Matrix / DMD', 'Modul Laser', 'Modul reglaj înălțime'] },
    { title: 'Becuri', items: ['Bec Xenon', 'Bec Halogen', 'Bec LED'] },
  ],
};
export default function FaruriForm(props) { return <BodyworkFields {...props} schema={schema} />; }
