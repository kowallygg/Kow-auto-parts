# KOW AUTO PARTS — Raport R19 și R20

Branch `codex/plan-modificari`. Baza de lucru a fost `55953c2`. Implementarea reutilizează registrul local de resurse, inventarul, tranzacțiile de ansamblu, formularele și backupul portabil. Nu modifică formatul bazei de date și nu schimbă ID-urile istorice. Niciun APK sau IPA nu a fost construit.

## R19

| Cerință | Stare | Rezultat |
|---|---|---|
| Selector € / Lei | Implementat | Moneda selectată este evidențiată și expusă ca selectată pentru accesibilitate. Selectoarele din formularul general și din editorul comercial folosesc aceleași valori EUR/RON. Schimbarea monedei nu convertește suma. Editarea păstrează moneda GBP istorică până la o modificare explicită. |
| Completă / Goală / Incomplet | Implementat în componenta comună | Afișează starea selectată. Incomplet rămâne bifă asociată stării Completă. Selectoarele refolosesc gestionarea existentă a dotărilor și accesoriilor. |
| Închiderea aplicației la căutarea din Home | Parțial | Home limitează randarea inițială la 24 de rezultate și permite încărcarea următoarelor fără schimbarea algoritmului, filtrului sau evidențierii. Testele JavaScript verifică rezultate, resetare, revenire și căutarea în Stoc. Cauza exactă a închiderii native nu a fost confirmată în lipsa reproducerii și a jurnalului de pe telefon. |
| Administrare stoc | Operația reversibilă implementată | Selecție totală, pe categorie, subcategorie și manuală, listă și număr înainte de confirmare. Arhiva cu fotografii este redeschisă și verificată înainte de actualizarea inventarului. Dacă inventarul se schimbă între previzualizare și scriere, operația se oprește. Mutarea în coș păstrează referințele și permite restaurarea împreună a componentelor. Selecțiile care despart ansambluri sunt respinse. Referințele din coș păstrează QR-urile și fotografiile rezervate. Eliberarea QR sau curățarea definitivă a fișierelor nu face parte din mutarea în coș. |
| Resetare istoric vânzări | Implementat cu backup verificat | Previzualizare, textul RESET, confirmare, backup verificat și scriere atomică. Elimină vânzările active și arhivate, retururile și evenimentele aferente. Stocul disponibil, înregistrările de proveniență și cheltuielile se păstrează. Testul verifică faptul că piesa vândută nu reapare în stoc. Backupul nativ și restaurarea de pe telefon rămân de verificat. |
| Capotă, Ușă și Portbagaj/Hayon | Parțial | Capota și ușa păstrează imaginile locale cu afișare contain și spațiu interior suplimentar. Randarea pe dispozitiv nu a fost verificată. Cele șase imagini Hayon existente au fost păstrate, deoarece setul corectat și tabelul de asociere lipseau. |

## R20

| Secțiunea planului | Stare | Rezultat și limite |
|---|---|---|
| 1. Ierarhie | Implementat | Motor și Anexe motor, șapte subcategorii Motor, șapte grupe de anexe și 63 de subcategorii secundare. Stocul reutilizează același arbore și aplică scope după descendenți. ID-urile locurilor noi rămân stabile și filtrele de inventar citesc subcategoriile din date. |
| 2. Reguli generale | Parțial | KM opțional editabil, preluare din proveniență și căutare după KM. Refolosește verificarea, compatibilitățile, codurile, fotografiile și selectorul de preț. Componentele legate folosesc identități și date comerciale proprii. Dotările încorporate în formular nu au toate același set de câmpuri comerciale individuale ca piesele legate. |
| 3. Bloc motor | Parțial | Cilindree, putere, dotări aprobate, sorb la pompe, poziție la capacele distribuției, baie și seturi piston cu bielă ca piese legate. Există acces la piston sau bielă și la vânzare selectivă. Selectorul unificat cu toate combinațiile cantitative și modurile de preț pe bucată/set nu este complet. |
| 4. Chiulasă | Parțial | Dotările aprobate, bifa de bujii, legarea capacului și a distribuției și sloturi pentru bancurile Motor V. Alegerea unei piese existente păstrează identitatea acesteia. Reconcilierea automată între o dotare încorporată și o piesă fizică publicată separat nu este completă. |
| 5. Baie ulei | Implementat în editorul de ansamblu | Tracțiune, senzor nivel ulei și două sloturi fizice cu identități și coduri proprii când bifa este activă. Fără sorb în formular. Vânzarea unei jumătăți folosește selecția comună. Fluxul integral pe telefon rămâne de testat. |
| 6. Capac culbutori și Motor V | Parțial | Bife Motor V și bușon, poziții stânga/dreapta, coduri proprii și copiere opțională între poziții. Toate combinațiile de date comune și specifice pe cele două bancuri au nevoie de verificare la editare și retur. |
| 7. Distribuție | Parțial | Subcategorie în Motor, dotări configurate și legare din Chiulasă prin sistemul existent. Refolosirea aceleiași identități este suportată la asocierea explicită din stoc. Reconcilierea automată cu o dotare încorporată rămâne deschisă. |
| 8. Motor gol | Parțial | Două bife specifice. La creare, blocul și chiulasa sunt componente interne, fără anunțuri separate. Capacul și baia se creează după bife. Modificarea ulterioară a bifelor nu reconciliază complet componentele interne existente. |
| 9. Motor complet | Parțial | Grupe de anexe expandabile, piese legate, sloturi pentru exemplare multiple, coduri și fotografii proprii. Piesele interne implicite nu apar ca anunțuri de stoc. Actualizarea celor două bife la editare are aceeași limitare ca Motor gol. |
| 10. Vânzări și De postat | Parțial | Vânzare integrală sau selecție de piese, o singură încasare. Vânzarea unei anexe păstrează restul în anunț, iar transferul opțional apare pentru bloc, chiulasă sau motor gol. Blocul lipsă împiedică revânzarea integrală. Testele verifică o anexă, blocul, transferul, păstrarea fotografiei și un retur. Combinațiile de retur după transfer, urmate de publicarea sau editarea ciornelor, nu au fost verificate exhaustiv. |
| 11. Formulare de anexe și turbo | Parțial | Sunt definite dotările aprobate. Anexele fără specificație proprie folosesc formularul general. Turbosuflanta acceptă Single/Bi/Tri/Quad, identificare individuală și o locație partajată, inclusiv protecție la mutarea din Setări. Identitatea unică este asigurată la asocierea unei piese din stoc. Asocierea automată cu toate dotările încorporate care pot fi vândute și separat rămâne incompletă. |
| 12. Pictograme | Parțial | Patru PNG-uri originale integrate și incluse în exporturile Android și iOS. Lipsesc 75 de pictograme Motor/Anexe, inclusiv cele 15 poziții marcate pentru validare în plan. În catalogul nou, aceste carduri au etichetă și nu folosesc o imagine generică în locul celei aprobate. |
| 13. Acceptanță | Parțial | Suita de regresie și exporturile JS au rulat. Auditul exhaustiv al tuturor fluxurilor R1–R20, testarea fizică Android/iOS și verificarea elementelor listate ca parțiale rămân deschise. |

## Pictograme

| ID | Fișier original |
|---|---|
| `engine_root` | `assets/motor/motor.png` |
| `engine_accessories` | `assets/motor/anexe_motor.png` |
| `motor_gol` | `assets/motor/motor_gol.png` |
| `capac_culbutori` | `assets/motor/capac_culbutori.png` |

Arhiva `KOW_Pictograme_Motor_4.zip` a trecut verificarea CRC. Cele patru imagini sunt PNG RGBA de 1254 × 1254, au pixeli transparenți și au fost verificate vizual. Au fost extrase nemodificate. Arhiva `KOW_pictograme_R19_R20.zip` nu a fost găsită în atașamente sau în repository. Nici tabelul ei de asociere nu a fost disponibil. Pentru activele lipsă, planul R20 §12 enumeră pozițiile vizuale de verificat înainte de acceptare.

## Fișiere

- Ecrane și formulare · `AddPartScreen.js`, `App.js`, `PartDetailsScreen.js`, `forms/EngineForm.js`, `forms/caroserie/SpecialFormPage.js`.
- Componente · `components/AdminSettings.js`, `components/StockAdministration.js`, `components/EngineCatalog.js`, `components/AssemblyEditor.js`, `components/AssemblyCommercialFields.js`, `components/SaleModal.js`, `components/CategoryTile.js`, `components/Chrome.js`, `components/PartArt.js`, `components/RubyControls.js`, `components/SpecialFormFields.js`.
- Registru și configurare · `config/engineCatalog.js`, `config/engineForms.js`, `config/partAssets.js`.
- Inventar și căutare · `domain/adminInventory.js`, `domain/engineSales.js`, `domain/ensemble.js`, `domain/history.js`, `domain/portableBackup.js`, `domain/stockAdministration.js`, `partSearch.js`, `services/backupFiles.js`.
- Verificare și resurse · `tests/r19-r20.test.mjs`, `tests/screens.test.cjs`, cele patru PNG-uri din tabel și acest raport.

## Verificări

- `npm test`: 118 teste trecute, inclusiv cinci teste noi de domeniu și un test de ecran pentru navigarea Motor, schimbarea în EUR, salvarea KM, remontare și căutare. Testele existente acoperă regresii de inventar, formulare, QR, backup, căutare, fotografii, retururi și rapoarte. Aceste rezultate nu certifică toate cerințele istorice. Limitele anterioare documentate în `RAPORT_IMPLEMENTARE_R16_R17_R18.md` rămân relevante.
- `npx expo export --platform all`: pachetele JavaScript/Hermes Android și iOS și resursele locale au fost exportate. Cele patru imagini aprobate apar în inventarul de active al exportului.
- Nu s-au rulat aplicația pe dispozitive fizice, camera, WhatsApp nativ, backupul între două telefoane sau scenarii reale de spațiu insuficient.
