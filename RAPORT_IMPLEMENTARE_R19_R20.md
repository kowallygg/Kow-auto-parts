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
| Capotă, Ușă și Portbagaj/Hayon | Parțial | Capota și ușa păstrează imaginile locale cu afișare contain și spațiu interior suplimentar. Randarea pe dispozitiv nu a fost verificată. Cele șase PNG-uri Hayon au fost înlocuite cu setul corectat din cele două arhive, inclusiv panoul plin pentru hayonul fără lunetă. |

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
| 12. Pictograme | Integrate | Catalogul R20 are 79 de pictograme locale pentru toate intrările, grupele și subcategoriile. Cele șase pictograme Hayon sunt actualizate separat la R19. |
| 13. Acceptanță | Parțial | Suita de regresie și exporturile JS au rulat. Auditul exhaustiv al tuturor fluxurilor R1–R20, testarea fizică Android/iOS și verificarea elementelor listate ca parțiale rămân deschise. |

## Pictograme

| ID | Fișier original |
|---|---|
| `engine_root` | `assets/motor/motor.png` |
| `engine_accessories` | `assets/motor/anexe_motor.png` |
| `motor_gol` | `assets/motor/motor_gol.png` |
| `capac_culbutori` | `assets/motor/capac_culbutori.png` |

Arhiva `KOW_Pictograme_Motor_4.zip` a trecut verificarea CRC. Cele patru imagini sunt PNG RGBA de 1254 × 1254, au pixeli transparenți și au fost verificate vizual. Au fost extrase nemodificate. Arhivele `KOW_R19_R20_Partea_1.zip` și `KOW_R19_R20_Partea_2.zip`, încărcate ulterior pe branch în `2089196`, au trecut verificarea CRC. Au furnizat 76 de PNG-uri RGBA de 512 × 512 cu transparență. Cele șase imagini Hayon au înlocuit fișierele din `assets/hayon/`, iar cele 70 de pictograme pentru anexe au fost extrase nemodificate în `assets/anexe_motor/`. Maparea la ID-urile aplicației este în `config/engineAnnexAssets.js`. Cele patru imagini deja aprobate din tabel au fost păstrate. Referințele și planșele au rămas în arhive.

Proprietarul a aprobat ulterior cele cinci imagini marcate inițial `de_validat`. Au fost extrase nemodificate în `assets/motor/` și asociate cu ID-urile `motor_complet`, `bloc_motor`, `chiulasa`, `baie_ulei` și `distributie`. Imaginea de bloc este asociată exclusiv cu Bloc motor și anexe, iar Motor gol folosește PNG-ul aprobat anterior. Toate cele 15 imagini de anexe marcate drept corectate și cele șase variante Hayon au fost inspectate vizual pe carduri albe. Unele extrageri din planșe au rezoluție sursă mică, conform tabelului distribuit.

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

### Verificare după integrarea arhivelor

- Testul de ecran verifică afișarea fiecărei grupe și subcategorii Motor/Anexe, sursa locală și modul `contain`. Verificarea Hayon rămâne acoperită de testele celor șase formulare.
- Fișierele schimbate pentru integrare sunt `components/EngineCatalog.js`, `config/engineCatalog.js`, `config/engineAnnexAssets.js`, `config/partAssets.js`, `tests/r19-r20.test.mjs`, `tests/screens.test.cjs`, acest raport și cele 76 de imagini.
- `npm test`: 119 din 119 teste trecute după integrarea imaginilor. Exporturile Expo JavaScript Android și iOS au reușit. Verificarea SHA-256 a confirmat pentru fiecare platformă cele 80 de PNG-uri vizate, identice cu fișierele locale. APK-ul nu a fost construit.
- După aprobarea celor cinci pictograme Motor, suita completă a trecut din nou cu 119 teste. Testul verifică ordinea și asocierea celor șapte imagini din pagina Motor. Exporturile Expo Android și iOS includ toate cele 85 de PNG-uri R19–R20, confirmate prin SHA-256.
