import AripaFataForm, { schema as AripaFataFormSchema } from './AripaFataForm';
import BaraSpateForm, { schema as BaraSpateFormSchema } from './BaraSpateForm';
import CapotaFataForm, { schema as CapotaFataFormSchema } from './CapotaFataForm';
import CarenajRoataForm, { schema as CarenajRoataFormSchema } from './CarenajRoataForm';
import GeamuriForm, { schema as GeamuriFormSchema } from './GeamuriForm';
import OglinziForm, { schema as OglinziFormSchema } from './OglinziForm';
import PortbagajHayonForm, { schema as PortbagajHayonFormSchema } from './PortbagajHayonForm';
import ScuturiForm, { schema as ScuturiFormSchema } from './ScuturiForm';
import TrapaPanoramicForm, { schema as TrapaPanoramicFormSchema } from './TrapaPanoramicForm';
import UsaForm, { schema as UsaFormSchema } from './UsaForm';

export const bodyworkForms = {
  aripa_fata: AripaFataForm,
  bara_spate: BaraSpateForm,
  capota: CapotaFataForm,
  carenaj: CarenajRoataForm,
  geamuri: GeamuriForm,
  oglinzi: OglinziForm,
  portbagaj: PortbagajHayonForm,
  scuturi: ScuturiForm,
  trapa_panoramic: TrapaPanoramicForm,
  usa: UsaForm,
};

export const bodyworkSchemas = Object.fromEntries([
  AripaFataFormSchema, BaraSpateFormSchema, CapotaFataFormSchema, CarenajRoataFormSchema, GeamuriFormSchema,
  OglinziFormSchema, PortbagajHayonFormSchema, ScuturiFormSchema, TrapaPanoramicFormSchema, UsaFormSchema,
].map(schema => [schema.id, schema]));
