import FrontAssemblyForm, { schema as FrontAssemblySchema } from './FrontAssemblyForm';
import FaruriForm, { schema as FaruriSchema } from './FaruriForm';
import StopuriForm, { schema as StopuriSchema } from './StopuriForm';
import ManerExteriorForm, { schema as ManerExteriorSchema } from './ManerExteriorForm';
import OrnamentExteriorForm, { schema as OrnamentExteriorSchema } from './OrnamentExteriorForm';
import BandouForm, { schema as BandouSchema } from './BandouForm';
import TragerForm, { schema as TragerSchema } from './TragerForm';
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
  fata_completa: FrontAssemblyForm,
  faruri: FaruriForm,
  stopuri: StopuriForm,
  maner: ManerExteriorForm,
  ornament: OrnamentExteriorForm,
  bandou: BandouForm,
  trager: TragerForm,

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
  FrontAssemblySchema,
  FaruriSchema, StopuriSchema, ManerExteriorSchema, OrnamentExteriorSchema, BandouSchema, TragerSchema,
  AripaFataFormSchema, BaraSpateFormSchema, CapotaFataFormSchema, CarenajRoataFormSchema, GeamuriFormSchema,
  OglinziFormSchema, PortbagajHayonFormSchema, ScuturiFormSchema, TrapaPanoramicFormSchema, UsaFormSchema,
].map(schema => [schema.id, schema]));
