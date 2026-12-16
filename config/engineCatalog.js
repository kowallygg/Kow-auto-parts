const entries = source => source.split('\n').map(line => {
  const [id, name] = line.split('|');
  return { id, name };
});

export const engineMain = entries(`motor_complet|Motor complet
motor_gol|Motor gol
bloc_motor|Bloc motor și anexe
chiulasa|Chiulasă și anexe
baie_ulei|Baie ulei și anexe
capac_culbutori|Capac culbutori și anexe
distributie|Distribuție și anexe`);

export const engineGroups = [
  { id: 'injectie', name: 'Injecție', children: entries(`injector|Injector
pompa_injectie|Pompă injecție / înaltă presiune
rampa_injectoare|Rampă injectoare
conducte_injectoare|Conducte injectoare
retur_injectoare|Instalație retur injectoare
pompa_tandem|Pompă tandem
regulator_combustibil|Regulator presiune combustibil`) },
  { id: 'admisie_evacuare', name: 'Admisie și evacuare', children: entries(`turbosuflanta|Turbosuflantă
compresor_mecanic|Compresor mecanic supraalimentare
compresor_electric|Compresor electric supraalimentare
galerie_admisie|Galerie admisie
galerie_evacuare|Galerie evacuare
clapeta_acceleratie|Clapetă accelerație
egr|EGR și răcitor gaze
conducte_turbina|Conducte turbină
actuator_turbina|Actuator turbină
supapa_aer_secundar|Supapă aer secundar
pompa_aer_secundar|Pompă aer secundar
supapa_turbo|Supapă recirculare turbo
intercooler_integrat|Intercooler integrat în galerie
actuator_admisie|Actuator galerie admisie
clapete_admisie|Clapete galerie admisie
disa|Supapă DISA`) },
  { id: 'electrica_vacuum', name: 'Electrică și vacuum', children: entries(`alternator|Alternator
electromotor|Electromotor
alternator_demaror|Alternator-demaror
instalatie_motor|Instalație electrică motor
bobine|Bobine inducție
modul_bujii|Modul bujii incandescente
senzori_motor|Senzori motor
electrovalve_motor|Electrovalve motor
pompa_vacuum|Pompă vacuum
rezervor_vacuum|Rezervor vacuum
distribuitor_vacuum|Distribuitor vacuum
conducte_vacuum|Conducte vacuum
venturi|Pompă vacuum Venturi (ejector vacuum Venturi)`) },
  { id: 'racire_ungere', name: 'Răcire și ungere', children: entries(`pompa_apa|Pompă apă
pompa_aux_apa|Pompă auxiliară electrică apă
termostat|Termostat
carcasa_termostat|Carcasă termostat
modul_pompa_termostat|Modul pompă apă și termostat
management_termic|Modul management termic
electrovalva_antigel|Electrovalvă antigel
carcasa_filtru_ulei|Carcasă filtru ulei
racitor_ulei|Răcitor ulei
termostat_ulei|Termostat ulei
conducte_ulei|Conducte ulei
conducte_antigel|Conducte antigel
flanse_antigel|Flanșe și racorduri antigel
joja|Jojă și tub jojă
vascocuplaj|Vâscocuplaj`) },
  { id: 'fulii_role', name: 'Fulii, role și întinzătoare', children: entries(`fulie_vibrochen|Fulie vibrochen
fulii_motor|Fulii motor
intinzatoare_curea|Întinzătoare curea
role_ghidaj|Role ghidaj`) },
  { id: 'suporti_anexe', name: 'Suporți și anexe', children: entries(`suporturi_motor|Suporturi motor
suporturi_anexe|Suporturi anexe
tampoane_motor|Tampoane motor`) },
  { id: 'alte_anexe', name: 'Alte anexe motor', children: entries(`compresor_ac|Compresor AC
pompa_servo|Pompă servodirecție
volanta|Volantă
scuturi_termice|Scuturi termice
alte_anexe_motor|Alte anexe`) },
];

export const engineTree = [
  { id: 'engine_root', name: 'Motor', children: engineMain },
  { id: 'engine_accessories', name: 'Anexe motor', children: engineGroups },
];

export const engineEntries = Object.fromEntries([...engineMain, ...engineGroups.flatMap(group => group.children)].map(row => [row.id, row]));
export const engineScopeMatches = (part, node) => !node ||
  (!!node.children ? node.children.some(child => engineScopeMatches(part, child)) : part.subcategory === node.id);
export const engineArt = id => ['engine_root', 'engine_accessories', 'motor_gol', 'capac_culbutori'].includes(id) ? id : undefined;

export function enginePathTo(id, nodes = engineTree) {
  for (const node of nodes) {
    if (node.id === id) return [];
    if (!node.children) continue;
    const descends = enginePathTo(id, node.children);
    if (descends) return [node, ...descends];
  }
  return null;
}
