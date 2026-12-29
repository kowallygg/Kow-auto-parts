import motor_complet from './motor_complet.js';
import motor_gol from './motor_gol.js';
import bloc_motor from './bloc_motor.js';
import chiulasa from './chiulasa.js';
import baie_ulei from './baie_ulei.js';
import capac_culbutori from './capac_culbutori.js';
import distributie from './distributie.js';
import injector from './anexe/injectie/injector.js';
import pompa_injectie from './anexe/injectie/pompa_injectie.js';
import rampa_injectoare from './anexe/injectie/rampa_injectoare.js';
import conducte_injectoare from './anexe/injectie/conducte_injectoare.js';
import retur_injectoare from './anexe/injectie/retur_injectoare.js';
import pompa_tandem from './anexe/injectie/pompa_tandem.js';
import regulator_combustibil from './anexe/injectie/regulator_combustibil.js';
import turbosuflanta from './anexe/admisie_evacuare/turbosuflanta.js';
import compresor_mecanic from './anexe/admisie_evacuare/compresor_mecanic.js';
import compresor_electric from './anexe/admisie_evacuare/compresor_electric.js';
import galerie_admisie from './anexe/admisie_evacuare/galerie_admisie.js';
import galerie_evacuare from './anexe/admisie_evacuare/galerie_evacuare.js';
import clapeta_acceleratie from './anexe/admisie_evacuare/clapeta_acceleratie.js';
import egr from './anexe/admisie_evacuare/egr.js';
import conducte_turbina from './anexe/admisie_evacuare/conducte_turbina.js';
import actuator_turbina from './anexe/admisie_evacuare/actuator_turbina.js';
import supapa_aer_secundar from './anexe/admisie_evacuare/supapa_aer_secundar.js';
import pompa_aer_secundar from './anexe/admisie_evacuare/pompa_aer_secundar.js';
import supapa_turbo from './anexe/admisie_evacuare/supapa_turbo.js';
import intercooler_integrat from './anexe/admisie_evacuare/intercooler_integrat.js';
import actuator_admisie from './anexe/admisie_evacuare/actuator_admisie.js';
import clapete_admisie from './anexe/admisie_evacuare/clapete_admisie.js';
import disa from './anexe/admisie_evacuare/disa.js';
import alternator from './anexe/electrica_vacuum/alternator.js';
import electromotor from './anexe/electrica_vacuum/electromotor.js';
import alternator_demaror from './anexe/electrica_vacuum/alternator_demaror.js';
import instalatie_motor from './anexe/electrica_vacuum/instalatie_motor.js';
import bobine from './anexe/electrica_vacuum/bobine.js';
import modul_bujii from './anexe/electrica_vacuum/modul_bujii.js';
import senzori_motor from './anexe/electrica_vacuum/senzori_motor.js';
import electrovalve_motor from './anexe/electrica_vacuum/electrovalve_motor.js';
import pompa_vacuum from './anexe/electrica_vacuum/pompa_vacuum.js';
import rezervor_vacuum from './anexe/electrica_vacuum/rezervor_vacuum.js';
import distribuitor_vacuum from './anexe/electrica_vacuum/distribuitor_vacuum.js';
import conducte_vacuum from './anexe/electrica_vacuum/conducte_vacuum.js';
import venturi from './anexe/electrica_vacuum/venturi.js';
import pompa_apa from './anexe/racire_ungere/pompa_apa.js';
import pompa_aux_apa from './anexe/racire_ungere/pompa_aux_apa.js';
import termostat from './anexe/racire_ungere/termostat.js';
import carcasa_termostat from './anexe/racire_ungere/carcasa_termostat.js';
import modul_pompa_termostat from './anexe/racire_ungere/modul_pompa_termostat.js';
import management_termic from './anexe/racire_ungere/management_termic.js';
import electrovalva_antigel from './anexe/racire_ungere/electrovalva_antigel.js';
import carcasa_filtru_ulei from './anexe/racire_ungere/carcasa_filtru_ulei.js';
import racitor_ulei from './anexe/racire_ungere/racitor_ulei.js';
import termostat_ulei from './anexe/racire_ungere/termostat_ulei.js';
import conducte_ulei from './anexe/racire_ungere/conducte_ulei.js';
import conducte_antigel from './anexe/racire_ungere/conducte_antigel.js';
import flanse_antigel from './anexe/racire_ungere/flanse_antigel.js';
import joja from './anexe/racire_ungere/joja.js';
import vascocuplaj from './anexe/racire_ungere/vascocuplaj.js';
import fulie_vibrochen from './anexe/fulii_role/fulie_vibrochen.js';
import fulii_motor from './anexe/fulii_role/fulii_motor.js';
import intinzatoare_curea from './anexe/fulii_role/intinzatoare_curea.js';
import role_ghidaj from './anexe/fulii_role/role_ghidaj.js';
import suporturi_motor from './anexe/suporti_anexe/suporturi_motor.js';
import suporturi_anexe from './anexe/suporti_anexe/suporturi_anexe.js';
import tampoane_motor from './anexe/suporti_anexe/tampoane_motor.js';
import compresor_ac from './anexe/alte_anexe/compresor_ac.js';
import pompa_servo from './anexe/alte_anexe/pompa_servo.js';
import volanta from './anexe/alte_anexe/volanta.js';
import scuturi_termice from './anexe/alte_anexe/scuturi_termice.js';
import alte_anexe_motor from './anexe/alte_anexe/alte_anexe_motor.js';

export const engineDefinitions = {
  motor_complet,
  motor_gol,
  bloc_motor,
  chiulasa,
  baie_ulei,
  capac_culbutori,
  distributie,
  injector,
  pompa_injectie,
  rampa_injectoare,
  conducte_injectoare,
  retur_injectoare,
  pompa_tandem,
  regulator_combustibil,
  turbosuflanta,
  compresor_mecanic,
  compresor_electric,
  galerie_admisie,
  galerie_evacuare,
  clapeta_acceleratie,
  egr,
  conducte_turbina,
  actuator_turbina,
  supapa_aer_secundar,
  pompa_aer_secundar,
  supapa_turbo,
  intercooler_integrat,
  actuator_admisie,
  clapete_admisie,
  disa,
  alternator,
  electromotor,
  alternator_demaror,
  instalatie_motor,
  bobine,
  modul_bujii,
  senzori_motor,
  electrovalve_motor,
  pompa_vacuum,
  rezervor_vacuum,
  distribuitor_vacuum,
  conducte_vacuum,
  venturi,
  pompa_apa,
  pompa_aux_apa,
  termostat,
  carcasa_termostat,
  modul_pompa_termostat,
  management_termic,
  electrovalva_antigel,
  carcasa_filtru_ulei,
  racitor_ulei,
  termostat_ulei,
  conducte_ulei,
  conducte_antigel,
  flanse_antigel,
  joja,
  vascocuplaj,
  fulie_vibrochen,
  fulii_motor,
  intinzatoare_curea,
  role_ghidaj,
  suporturi_motor,
  suporturi_anexe,
  tampoane_motor,
  compresor_ac,
  pompa_servo,
  volanta,
  scuturi_termice,
  alte_anexe_motor,
};
