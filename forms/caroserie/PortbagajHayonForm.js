import React from 'react';
import BodyworkFields, { materials } from './BodyworkFields';

import PortbagajSedanForm from './PortbagajSedanForm';
import HayonLunetaFixaForm from './HayonLunetaFixaForm';
import HayonLunetaIndependentaForm from './HayonLunetaIndependentaForm';
import HayonDivizatForm from './HayonDivizatForm';
import HayonFaraLunetaForm from './HayonFaraLunetaForm';
import UsiSpateLateraleForm from './UsiSpateLateraleForm';

const forms = { sedan: PortbagajSedanForm, fixa: HayonLunetaFixaForm, independenta: HayonLunetaIndependentaForm,
  divizat: HayonDivizatForm, fara: HayonFaraLunetaForm, laterale: UsiSpateLateraleForm };

const separate = 'Lunetă cu deschidere separată';
const combinedModule = 'Modul iluminare număr / deschidere hayon';
export const schema = {
  id: 'portbagaj', extras: true, retired: ['Buton portbagaj + iluminare număr'], facelift: true, compatibility: true,
  fields: [{ name: 'Material', options: materials }],
  attributes: ['Deschidere electrică', 'Soft Close', separate, 'Hayon din două bucăți'],
  groups: [
    { title: 'Prindere și deschidere', items: ['Balama stânga', 'Balama dreapta', 'Amortizor hayon', 'Amortizor electric hayon',
      'Motor deschidere hayon', 'Broască închidere', 'Sistem Soft Close', 'Mâner deschidere exterior', 'Buton deschidere exterior', 'Buton închidere interior'] },
    { title: 'Lunetă și ștergere', items: ['Lunetă', 'Motor ștergător lunetă', 'Braț ștergător', 'Duză spălare lunetă'] },
    { title: separate, when: { flag: separate }, items: ['Broască închidere lunetă', 'Balamale lunetă', 'Amortizoare lunetă', 'Mâner deschidere lunetă', 'Buton deschidere lunetă'] },
    { title: 'Iluminare și electronică', items: ['Stop stânga', 'Stop dreapta', 'Stop central frână', 'Iluminare număr înmatriculare',
      'Cameră marșarier', 'Cameră 360°', 'Antenă Keyless', 'Instalație electrică', 'Amplificator antenă', 'Antenă radio',
      { name: combinedModule, flags: ['Iluminare număr', 'Buton deschidere', 'Cameră marșarier', 'Mâner deschidere'] }],
      hint: 'Înregistrează o piesă individual separat doar dacă este un exemplar fizic distinct de ansamblu.' },
    { title: 'Estetică', items: ['Eleron', 'Emblemă', 'Ornament cromat', 'Ornament număr înmatriculare', 'Ornament interior hayon'] },
  ],
};

export default function PortbagajHayonForm(props) {
  const Form = forms[props.hayonType];
  return Form ? <Form {...props} /> : <BodyworkFields {...props} schema={schema} />;
}
