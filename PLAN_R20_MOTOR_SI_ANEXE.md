# R20 — Motor și anexe (plan final agreat)

**Statut:** documentație pentru implementare ulterioară, nu implementare efectuată. Înlocuiește lista de lucru anterioară R20. Lucru exclusiv pe branch-ul de lucru `codex/plan-modificari`; nu modifica `main`, nu genera build și nu publica aplicația în etapa de documentare. R19 rămâne un plan separat și trebuie păstrat.

## 1. Ierarhie, navigație și arhitectură

Categoria principală **Motor și anexe** deschide o pagină cu două butoane:
- **Motor**
- **Anexe motor**

Pagini, configurații și formulare modulare, separate după responsabilitate, fără un singur formular monolitic. Aceeași ierarhie și aceleași ID-uri stabile în Adaugă piesă, Stoc, Editare și filtre. Reutilizează infrastructura existentă a caroseriei, ansamblurilor și dotărilor. Carduri pătrate, două coloane, fundal și stil identice cu aplicația, pictograma reprezentând întreaga piesă, fără tăiere sau deformare. Back revine la nivelul anterior; reselectarea aceleiași categorii trebuie să funcționeze. Căutarea dintr-un nivel este limitată la acel nivel și descendenții lui.

### 1.1. Motor — pagina de subcategorii

În ordine:
1. Motor complet
2. Motor gol
3. Bloc motor și anexe
4. Chiulasă și anexe
5. Baie ulei și anexe
6. Capac culbutori și anexe
7. Distribuție și anexe

Ultimul punct reflectă decizia ulterioară de a muta distribuția variabilă de la Anexe motor la Motor, în Distribuție și anexe. Distribuția variabilă rămâne disponibilă și în formularul Chiulasă și anexe, ca piesă sau dotare a aceleiași entități fizice, fără anunț/stoc duplicat.

### 1.2. Anexe motor — pagina celor șapte grupe

Fiecare grupă deschide o pagină separată cu subcategorii și pictograme individuale. Aceasta este repartizarea finală; numerele de mai jos sunt doar pentru documentare.

| Injecție | Admisie și evacuare | Electrică și vacuum |
|---|---|---|
| Injector | Turbosuflantă | Alternator |
| Pompă injecție / înaltă presiune | Compresor mecanic supraalimentare | Electromotor |
| Rampă injectoare | Compresor electric supraalimentare | Alternator-demaror |
| Conducte injectoare | Galerie admisie | Instalație electrică motor |
| Instalație retur injectoare | Galerie evacuare | Bobine inducție |
| Pompă tandem | Clapetă accelerație | Modul bujii incandescente |
| Regulator presiune combustibil | EGR și răcitor gaze | Senzori motor |
| | Conducte turbină | Electrovalve motor |
| | Actuator turbină | Pompă vacuum |
| | Supapă aer secundar | Rezervor vacuum |
| | Pompă aer secundar | Distribuitor vacuum |
| | Supapă recirculare turbo | Conducte vacuum |
| | Intercooler integrat în galerie | Pompă vacuum Venturi (ejector vacuum Venturi) |
| | Actuator galerie admisie | |
| | Clapete galerie admisie | |
| | Supapă DISA | |

| Răcire și ungere | Fulii, role și întinzătoare | Suporți și anexe | Alte anexe motor |
|---|---|---|---|
| Pompă apă | Fulie vibrochen | Suporturi motor | Compresor AC |
| Pompă auxiliară electrică apă | Fulii motor | Suporturi anexe | Pompă servodirecție |
| Termostat | Întinzătoare curea | Tampoane motor | Volantă |
| Carcasă termostat | Role ghidaj | | Scuturi termice |
| Modul pompă apă și termostat | | | Alte anexe |
| Modul management termic | | | |
| Electrovalvă antigel | | | |
| Carcasă filtru ulei | | | |
| Răcitor ulei | | | |
| Termostat ulei | | | |
| Conducte ulei | | | |
| Conducte antigel | | | |
| Flanșe și racorduri antigel | | | |
| Jojă și tub jojă | | | |
| Vâscocuplaj | | | |

**63 subcategorii secundare în total**: 7 + 16 + 13 + 15 + 4 + 3 + 5. Distribuție variabilă nu mai este a 64-a subcategorie aici.

Încadrări:
- Conducte turbină: strict conductele metalice de tur/retur, nu conducte sau furtunuri de aer/admisie/intercooler.
- Senzori motor: inclusiv senzori arbori cu came și senzor ax excentric Valvetronic, nu în Chiulasă.
- Electrovalve motor: inclusiv convertor presiune vacuum.
- Distribuitor vacuum: bloc distribuitor/valve de vacuum, exemplu VAG, nu o pompă tandem.
- Pompă vacuum Venturi: ejector care utilizează efectul Venturi, distinct de pompa mecanică/electrică de vacuum.
- Actuator bypass EGR: dotare în EGR/răcitor, nu categorie separată.
- Actuator turbină: poate exista ca articol independent atunci când este efectiv disponibil separat; turbosuflanta postată rămâne întreagă, fără descompunere automată.

### 1.3. Piese rezervate pentru alte capitole

Nu le implementa acum în Anexe motor: pompă combustibil mecanică, carcasă filtru combustibil, carburator, separator vapori ulei, ECU, delcou, ventilator vâscos, bujii de aprindere/incandescente individuale, supapă purjare EVAP și răcitor combustibil separat de motor. Încadrarea lor definitivă se stabilește ulterior. Nu adăuga subcategorii pe baza propunerilor tehnice neverificate/neasumate din lista de lucru.

**Accesorii cavitate motor (capitol viitor):** carcasă filtru aer, conducte admisie, furtunuri admisie și intercooler, capac ornamental motor. Locul exact în ierarhia categoriilor va fi stabilit ulterior. Nu crea această categorie în R20. Pompă ulei, distribuție, capace distribuție intră la Motor conform secțiunilor următoare. Rezervorul servo separat pe caroserie va intra la Direcție, nu la pompa servo.

## 2. Reguli generale pentru formulare

- Identificarea/proveniența, compatibilitățile, codurile OEM/producător (unde relevante), pozele, cantitatea, prețul Lei/€, QR KOW și locația reutilizează sistemele generale existente. Precompletează din mașina/lotul asociat acolo unde datele sunt disponibile; utilizatorul poate corecta compatibilitățile. Fără câmpuri duplicate între formular și AddPartScreen.
- Adaugă **KM** ca rubrică opțională generală în AddPartScreen dacă nu există deja. Precompletează din mașina asociată, cu editare manuală, fără să modifice kilometrajul mașinii sursă. Nu impune KM pentru piese individuale fără proveniență cunoscută.
- Reutilizează cardul compact **Verificat / Neverificat** în toate subcategoriile, inclusiv cele deja implementate, dacă nu există. Valoare neobligatorie/necunoscută pentru date vechi; nu marca automat verificat.
- Dotările selectate se extind ca la Hayon/Uși: cod dotare nr. 1, buton discret pentru coduri suplimentare, plus verde pentru încă o dotare fizică. Fotografie directă, galerie, scanare/citire QR conform componentelor existente, asociere poze din anunțul părinte, QR, preț și locație individuală unde se aplică. Nu repeta acțiunile foto pentru fiecare cod al aceleiași dotări. Fiecare exemplar are propria identitate.
- Nu impune poziție dacă nu este necesară. Pentru motor V, vezi secțiunea dedicată.
- Respectă sistemul existent Completă/Goală + checkbox Incomplet, unde este relevant; nu îl transforma într-o alegere exclusivă în trei stări și nu confunda selectarea conținutului cu starea de verificare.
- Dacă anumite dotări sunt accesibile și dintr-o subcategorie individuală, folosește o singură identitate de stoc. Un rezultat contextual poate indica ansamblul părinte. Nu creezi două bucăți fizice, două QR-uri obligatorii pentru aceeași piesă sau două încasări.
- În formularele nespecificate în detaliu, folosește câmpurile generale și doar dotările validate mai jos; nu inventa caracteristici suplimentare în R20.

## 3. Bloc motor și anexe

Formular de bloc și piese aferente, cu posibilitatea de a posta blocul sau componente efectiv disponibile, individual ori împreună. Identificarea generală include cod motor, cilindree și putere (CP/kW) dacă nu sunt deja disponibile în cardul general. KM exclus de aici, fiind câmp general.

Piese/dotări:
- Bloc motor.
- Vibrochen.
- Pistoane și biele: selector **Piston cu bielă / Piston / Bielă**. Permite seturi sau exemplare individuale și combinații, cantitate, coduri, preț pe bucată sau pe set; după vânzarea doar a pistonului, biela rămâne disponibilă și invers. Nu număra un set și componentele lui de două ori. Nu obliga dezmembrarea pistoanelor cu biele.
- Capac lagăre vibrochen.
- Bedplate (semicarter inferior structural).
- Arbori de echilibrare (balansieri).
- Pompă ulei cu balansieri.
- Capace distribuție: opțiunile anterioare 17/18/19 reunite într-o singură dotare repetabilă, cu selectare poziție și coduri proprii când sunt mai multe.
- Ansamblu distribuție.
- Pompă ulei.
- Baie ulei.
- Alte componente, dacă sunt necesare.

**Pompă ulei:** atât pompa simplă, cât și ansamblul pompă cu balansieri pot avea checkbox „Conține sorb”. Sorbul nu este subcategorie și nu apare în formularul Baie ulei.

**Baie ulei:** o singură dotare cu bifa „Din două bucăți” (superioară/semibaie și inferioară), coduri distincte, date pe fiecare bucată dacă se postează/vinde separat. Nu crea două subcategorii. Permite vânzare integrală sau parțială dacă este fizic posibil.

Excluse din lista veche: elementele mici pe care utilizatorul nu le vinde separat, inclusiv cuzineți, și caracteristicile/defectele eliminate în discuție. Nu le reintroduce în formular sub alte denumiri.

## 4. Chiulasă și anexe

Dotările și componentele selectabile sunt:
1. Chiulasă
2. Ax cu came admisie
3. Ax cu came evacuare
4. Semichiulasă cu axe (denumirea finală pentru carcasa axelor)
5. Capace lagăre axe
6. Supape admisie
7. Supape evacuare
8. Arcuri supape
9. Tacheți (denumirea simplificată aprobată)
10. Culbutori
11. Ax culbutori
12. Pinioane axe cu came
13. Variatoare axe cu came VANOS/VVT
14. Electrovalve VANOS/VVT
15. Ansamblu VANOS
16. Motor Valvetronic
17. Ax excentric Valvetronic
18. Actuatoare Audi Valvelift
19. Întinzător distribuție
20. Capace distribuție
21. Suport injectoare
22. Alte componente
23. Capac culbutori

Bifa **Conține bujii incandescente** (informațională, fără piesă individuală obligatorie). Nu solicita numărul de supape/cilindri dacă se deduce din cod motor și nu reintroduce câmpurile și componentele eliminate. Senzorii arborilor și Valvetronic se găsesc la Senzori motor; flanșele/racordurile și alte anexe mutate se păstrează în subcategoria lor.

Capac culbutori: când este bifat, se extinde componenta reutilizabilă din secțiunea 6 cu cod, poze/atașare din fotografiile inițiale, QR, preț/locație și datele relevante. Piesa primește acces și din categoria dedicată Capac culbutori și anexe, indicând părintele — aceeași bucată fizică, nu două stocuri. La vânzarea separată se actualizează chiulasa părinte, relațiile și stocul.

### 4.1. Motor V — logică reutilizabilă Chiulasă și Capac culbutori

- Checkbox **Motor V**; doar atunci afișează pozițiile Stânga și Dreapta. Utilizatorul poate selecta una sau ambele în funcție de disponibilitate.
- Când sunt ambele, oferă „Copiază detaliile pe partea opusă”. Copiere opțională, nu crea automat o piesă fizică inexistentă.
- Copiază datele comune și selecția dotărilor/editabilă; schimbă poziția. Nu copia automat identitatea, QR, coduri specifice, poze specifice, preț sau locație; acestea se completează/confirmă independent. Aceasta este regula de siguranță pentru a evita asocierea eronată a datelor individuale.
- Permite editarea fiecărei părți, postare și vânzare individuală sau set; menține corect disponibilitatea și relațiile după vânzare.

## 5. Baie ulei și anexe

Formular simplu:
- Dotare **Senzor nivel ulei**, cu formular compact conform regulii generale.
- Tracțiune Față / Spate / 4x4.
- Checkbox **Din două bucăți**, cu partea superioară (semibaie) și inferioară, coduri/date independente, posibilitate de vânzare separată sau ansamblu.
- Nu adăuga alte dotări din lista inițială. Fără sorb (acesta este bifa pompei de ulei la Bloc motor).

## 6. Capac culbutori și anexe

Formular simplu: checkbox **Conține bușon ulei**; fără alte dotări neaprobate. Aplica aceeași logică Motor V, poziții și copiere detalii (secțiunea 4.1). Reutilizează modulul și pentru capacul atașat chiulasei. Nu dubla identitatea sau cantitatea.

## 7. Distribuție și anexe

Subcategorie sub Motor, nu sub Anexe motor. Permite postarea distribuției și componentelor ei, inclusiv distribuția variabilă recuperată de pe chiulase defecte:
- Ansamblu distribuție / capace distribuție / întinzător distribuție, cu opțiunile relevante deja prevăzute pentru bloc/chiulasă.
- Ansamblu VANOS.
- Variatoare axe cu came VANOS/VVT.
- Electrovalve distribuție variabilă VANOS/VVT.
- Motor Valvetronic.
- Ax excentric Valvetronic.
- Actuatoare Audi Valvelift.
- Alte componente de distribuție, conform completării manuale.

Senzorii rămân la Senzori motor. Refolosește aceleași ID-uri de tip și aceeași relație către piesa fizică, inclusiv când este selectată în Chiulasă și anexe. Nu introduce automat anunțuri noi pentru dotări doar fiindcă sunt bifate pe o chiulasă ori un motor.

## 8. Motor gol

Un anunț de motor gol nu deschide formulare individuale de bloc, chiulasă etc. și nu generează anunțuri automate pentru aceste piese.

- Datele generale de identificare, cod motor, proveniență, KM, preț, QR, poze, locație, compatibilități, verificat/neverificat.
- **Numai două bife de conținut specifice:** Conține capac culbutori și Conține baie ulei. Pot lipsi. Blocul și chiulasa sunt implicit parte a motorului gol la adăugare.
- Nu cere detalierea fiecărui accesoriu intern al motorului gol și nu face vizibile blocul sau chiulasa ca stoc independent.
- Vânzarea poate fi integrală sau parțială (bloc, chiulasă, capac, baie etc., conform disponibilității). Vezi regulile secțiunii 10.

## 9. Motor complet

- Formular general de motor și aceleași două bife de conținut de bază ca Motor gol.
- Card cu anexele motorului, organizate după cele șapte grupe din secțiunea 1.2.
- Fiecare anexă fizică se bifează și se extinde în același sistem de la Hayon/Uși: cod/coduri, poze din anunțul părinte sau noi, QR, preț și locație individuală când este necesar, observații și posibilitatea mai multor exemplare. Reutilizează formularele de anexe existente, inclusiv ansamblul turbinelor (o locație comună).
- Nu solicita formulare separate pentru fiecare piesă internă a motorului gol.
- O singură postare părinte Motor complet, nu anunțuri individuale automate pentru fiecare accesoriu. Starea de disponibilitate a componentelor trebuie păstrată pentru vânzările parțiale. Căutarea poate indica piesa în motorul complet, dar nu o număra ca anunț independent. Păstrează sistemul de relații al ansamblurilor și fotografiile corect asociate.

## 10. Vânzare din Motor complet / Motor gol și De postat

La vânzare din anunțul părinte, permite să alegi:
- Motor complet, cu tot ce este efectiv disponibil.
- Motor gol (din Motor complet), fără anexele neincluse.
- Motor gol plus una sau mai multe anexe selectate (ex.: turbo și alternator).
- Chiulasă sau Bloc motor.
- Capac culbutori, baie ulei, una sau mai multe anexe, după caz.

Afișează numai piesele disponibile și respectă incluzia: vânzarea motorului gol include blocul, chiulasa și bifele de conținut încă prezente; nu permite selectarea/taxarea dublă a acestora. Dacă o componentă a fost vândută anterior, nu o include automat din nou. O singură tranzacție pentru combinația selectată, cu total introdus de utilizator și lista exactă a pieselor/QR-urilor incluse; fără dublarea încasărilor, cantității sau istoricului.

**Regula esențială pentru De postat:**
- Vânzare doar de capac, baie ori anexe (chiar mai multe): păstrează anunțul motorului, marchează acele piese ca vândute/lipsă și actualizează starea. NU trimite automat restul în De postat și nu cere desfacerea motorului.
- Când se vinde motorul gol din Motor complet, chiulasa sau blocul, apare opțional checkbox nebifat „Trimite piesele rămase în De postat”. Utilizatorul decide.
- Dacă bifează: creează drafturi numai pentru piesele rămase, disponibile, fără dubluri, folosind toate datele deja completate (coduri, fotografii, QR, preț/locație, proveniență, compatibilitate); utilizatorul le verifică înainte de publicare. Pentru piesele nedetaliate, păstrează datele comune disponibile, nu inventa coduri sau poze specifice.
- Dacă nu bifează: păstrează disponibilitatea pieselor rămase legată de anunțul părinte, cu statut incomplet/corect; motorul de bază vândut nu mai poate fi revândut ca motor gol/complet. Permite gestionarea și postarea ulterioară a restului, fără apariția automată a anunțurilor.
- La vânzarea integrală, marchează ansamblul și tot ce s-a inclus drept vândut, fără drafturi pentru piese care nu mai există.
- Retur/anulare: restaurează disponibilitatea exactă, elimină dublarea în istoric, verifică eventualele drafturi apărute între timp. Păstrează integritatea QR, a fotografiilor, a prețurilor și legăturilor. Folosește tranzacții/rollback dacă există suport; nu lăsa o vânzare parțial salvată.

## 11. Formularele speciale ale anexelor

Reutilizare modelul existent de Ușă/Hayon: piesa principală și dotările pot fi selectate individual sau simultan. Dacă piesa principală nu este disponibilă, se poate posta doar componenta necesară, fără să inventăm prezența piesei principale. Fără descompunere excesivă sau generare dublă de stoc.

| Subcategorie | Dotări / opțiuni specifice aprobate |
|---|---|
| Alternator | Alternator și/sau Fulie; fără regulator, punte diode etc. |
| Electromotor | Electromotor întreg; fără descompunere internă. |
| Compresor AC | Compresor, Fulie, Ambreiaj electromagnetic, Electrovalvă. |
| Pompă injecție | Pompă, Regulator debit, Regulator presiune. |
| Rampă injectoare | Rampă, Senzor presiune, Regulator presiune. |
| Galerie admisie | Galerie, Clapete, Actuator, Intercooler integrat, Senzori, DISA. |
| Carcasă filtru ulei | Carcasă, Răcitor ulei motor, Răcitor ulei cutie (ex. BMW), Capac filtru, Senzori. |
| Pompă apă | Pompă, Fulie, Termostat, Actuator. |
| Pompă servodirecție | Pompă, Fulie, Rezervor numai dacă este atașat fizic de pompă. |
| EGR și răcitor gaze | Supapă EGR, Răcitor EGR, Actuator bypass; o piesă principală sau ambele. |
| Suport motor | Suport și doar Tampon ca dotare. |

O componentă precum DISA, regulator, intercooler integrat sau răcitor ulei poate fi disponibilă și separat în ierarhie; leagă de entitatea fizică, fără dubluri. Utilizatorul a acceptat schema generală pentru celelalte anexe, nu o listă exhaustivă de câmpuri specializate pentru fiecare. Folosește formularul general unde nu este definit unul special.

### 11.1. Turbosuflantă / ansamblu turbo

- Selector Single Turbo / BiTurbo / TriTurbo / QuadTurbo, pentru 1–4 turbine.
- Turbinele rămân piese întregi. Sloturi independente, inclusiv ansamblu incomplet. Poziție/tip configurabile, fără clasificare impusă mică/medie/mare (pot fi identice).
- Cod OEM, cod producător, fotografii, QR, preț, observații pentru fiecare turbină; totalul componentelor și prețul ansamblului editabil, conform sistemului existent.
- **O singură locație de depozitare pentru subcategoria Turbosuflantă, indiferent de tip/număr.** Locația se moștenește în fiecare componentă; nu afișa câmpuri de locație separate pentru fiecare turbină. Dacă ansamblul apare pe motor complet, locația ansamblului turbo rămâne una singură.
- Permite publicare/vânzare integrală, una sau mai multe turbine, cu păstrarea restului și actualizarea statusului. Nu multiplica stocul/QR/încasările. Utilizează relațiile, retururile și asocierea fotografiilor deja existente.

## 12. Pictograme și active vizuale

- Respectă pictogramele aprobate în conversație, nu le înlocui cu imagini generice din recapitulări. Pentru Motor/Anexe motor și tile-urile Motor se păstrează imaginile aprobate din recapitulare, în măsura în care sunt disponibile ca fișiere. Pentru celelalte, păstrează seturile inițiale aprobate și numai corecțiile solicitate.
- 2 pictograme pentru intrările Motor și Anexe motor, 7 pentru pagina Motor, 7 pentru grupele Anexe motor și câte una pentru fiecare dintre cele 63 de subcategorii secundare. Pictograme individuale PNG cu fundal transparent, fără text/ramă, același stil realist metalic și dimensiune vizuală coerentă. Cardul real oferă eticheta accesibilă. Nu tăia piesa, nu o deforma.
- La Hayon, folosește setul corectat din R19, nu alternativa din recapitulare.
- Corecțiile vizuale solicitate în mod expres pentru anexele motorului: instalație retur injectoare, pompă tandem, regulator presiune combustibil, compresor mecanic supraalimentare, compresor electric supraalimentare, EGR/răcitor gaze, conducte metalice tur/retur turbină, pompă vacuum, distribuitor vacuum, ejector Venturi, carcasă termostat, carcasă filtru ulei, răcitor ulei, flanșe/racorduri antigel, fulii motor.
- Pentru pompă tandem și distribuitor vacuum, utilizează variantele VAG aprobate ultima dată, nu primele variante generice.
- Referințele originale din conversație includ: `Infografică piese motor auto în română.png`, `Catalog de piese auto industriale.png`, `Colaj infografic piese auto etichetate în română.png`, `Grilă accesorii motor auto TDI.png`, `Pompa tandem și valvă vacuum VAG.png`, `Comparație pompe și valve vacuum auto.png`.
- Aceste referințe sunt nume de imagini din conversație, nu afirmații că există deja active individuale în repository. Arhiva și maparea fișierelor se pregătesc separat. Dacă un asset aprobat lipsește, raportează-l; nu folosi altă pictogramă neaprobată și nu schimba designul stabilit.
- La integrare folosește registrul de assets local existent, cu mapare pe ID-uri stabile, fără descărcări în timpul utilizării sau dependențe de linkuri externe.

## 13. Verificări de acceptanță la viitoarea implementare

- [ ] Navigare completă Motor/Anexe, toate cele șapte grupe și 63 subcategorii, același arbore în Stoc și Adaugă piesă. Back/reselectare funcționale; căutare limitată la context.
- [ ] Toate formularele afișează datele comune, câmpurile specifice aprobate, codurile, pozele, QR și prețurile fără duplicate. Salvare/editare/redeschidere păstrează starea.
- [ ] KM general opțional; Verificat/Neverificat; compatibilitatea cu datele existente și backup/restaurare.
- [ ] Bloc: piston cu bielă, piston individual, bielă individuală, seturi, vânzare parțială cu actualizarea corectă; bife sorb și baie în două bucăți.
- [ ] Chiulasă și capac: motor în linie fără poziții, motor V cu o parte sau ambele, copiere opțională, cod/QR separat; capac componentă accesibilă și individual fără dublare.
- [ ] Baie în două bucăți, coduri separate, vânzare separată; fără sorb.
- [ ] Distribuție variabilă disponibilă din Motor și Chiulasă, cu o singură identitate fizică.
- [ ] Motor gol: numai două bife specifice; fără publicare automată a blocului/chiulasei.
- [ ] Motor complet: anexe selectabile și detaliabile; atașare foto din părinte; preț/QR/locație conform regulilor.
- [ ] Vânzare motor complet, motor gol, motor gol + anexe, chiulasă, bloc; vânzare capac/baie/anexe fără mutarea restului în De postat; opțiunea De postat numai la vânzarea core-ului, atât bifată, cât și nebifată; retur/anulare.
- [ ] Turbosuflantă Single/Bi/Tri/Quad, o locație comună, vânzare parțială/întreagă; QR unice și totaluri corecte.
- [ ] Formulare speciale selectabile individual/împreună, fără dublarea stocului sau încasărilor.
- [ ] Pictograme corecte, fără crop; păstrează R19 și toate funcțiile R1–R18. Testează regresiile Home search, selecția monedei/stării, vânzări, retururi, administrare stoc și relațiile ansamblurilor.
- [ ] Migrații nedistructive, fără ștergerea înregistrărilor existente; actualizează filtrele, căutarea, backup-ul și restaurarea să recunoască noua ierarhie.
- [ ] Raportează fișierele modificate, testele executate și limitările reale. Nu pretinde că a fost efectuat un test neexecutat.

**În acest moment se salvează doar acest plan.** Pictogramele și promptul de implementare sunt livrabile separate. Nu se rulează build, nu se face merge și nu se schimbă codul aplicației.
