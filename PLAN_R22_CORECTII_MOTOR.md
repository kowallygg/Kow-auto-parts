# KOW AUTO PARTS — PLAN R22
## Compactare generală și corecții Motor și anexe (prima etapă)

**Bază verificată:** `codex/plan-modificari`, commit R21 `a7970542efda4afe24713d00c6d0b54259e8c9c3`.
Utilizatorul a instalat R21 și a confirmat că navigarea Motor și anexe funcționează. R22 este următoarea etapă, cu toate cerințele convenite până la Capac culbutori și anexe inclusiv.
**Nu implementa încă alte subcategorii sau funcții neaprobate. Nu lansa build, export, merge în main sau reset de date fără acord explicit.** Lucrează în branch-ul Codex; păstrează R21 funcțional.

## 1. Card comun, compact, pentru identificarea piesei — TOATĂ aplicația

Creează/refactorizează un card comun reutilizabil, configurabil după categorie/subcategorie și context (piesă individuală, ansamblu, componentă, editare). Folosește componentele existente, fără duplicarea logicii de memorare, selectare, validare și salvare. Aplică atât în formularul specific, cât și în formularul general unde aceleași rubrici există; nu afișa aceeași rubrică de două ori în flux.

Layout pe un ecran de telefon, două coloane egale, spațiere redusă, etichete discrete în interior, butoane + mici:

| Rând | Stânga | Dreapta |
|---|---|---|
| 1 | Marcă | Model |
| 2 | An fabricație | Ani compatibili (multiselect existent) |
| 3, unde se aplică | Cilindree (cm³) | Putere (kW / CP) |
| 4, unde se aplică | Diesel / Benzină (selector compact) | — (poate fi pe rând întreg) |
| 5, unde se aplică | Cod motor original | Cod motor compatibil + |
| 6, numai unde se aplică | Cod vopsea | Culoare |
| 7, numai unde se aplică | Cod OEM + | Cod producător + |

Ordinea efectivă este compactă în fiecare formular; ascunde rândurile neaplicabile, nu lasă jumătăți goale inutile. Modelul depinde de marcă, sugestiile și selectorul de ani se păstrează, la fel și lista de alte perechi marcă/model compatibile: buton compact și rânduri pereche când utilizatorul adaugă. Diversele coduri OEM/producător rămân liste multiple, independente, cu adăugare și eliminare. Nu scurta sau trunchia valorile efective salvate; la ecrane mici permite wrap sau formă adaptivă, fără scroll orizontal. Nu schimba scopul câmpurilor celorlalte categorii.

Exemplu Bară față (caroserie):
```text
[ Marcă              | Model              ]
[ An fabricație       | Ani compatibili    ]
[ Cod vopsea          | Culoare            ]
[ Cod OEM         +   | Cod producător  +  ]
[ + Marcă și model compatibile             ]
[ Completă | Goală | Incompletă             ]  (status existent, separat unde este cazul)
```
La capotă, aripă, ușă, portbagaj și celelalte piese pentru care regulile R16+ ascund codurile principale, păstrează acele reguli. La piesele nevopsite, păstrează ascunderea culorii. Nu elimina codurile dotărilor. **Nu adăuga câmpuri de motor la piese de caroserie dacă formularul lor nu le folosește deja.** Dotările și pozițiile specifice rămân funcționale.

Surse relevante: `components/SpecialFormFields.js` (IdentificationFields), `components/VehicleFields.js`, `components/YearSelect.js`, `components/CompatibilityFields.js`, `components/ComponentForm.js` (CodeList), `forms/caroserie/BodyworkFields.js`, formularele speciale/registrul caroseriei, `AddPartScreen.js`, `config/categories.js`, `config/partFormRules.js`. Refactorizarea să fie comună, nu modificări copy-paste în zeci de formulare.

## 2. Identificare motor — întreaga categorie Motor și anexe

În toate cele 7 subcategorii Motor și toate cele 63 de tipuri de anexe, inclusiv formulare generice, individuale, în ansambluri și editare:
- Ascunde complet **Cod vopsea** și **Culoare**. Nu propaga culoarea motorului din mașină/lot în componente. Nu șterge date istorice deja salvate; nu le mai expune ca rubrici motor.
- Adaugă cilindree (cm³), putere (kW; CP acceptat/afișat coerent fără pierderea unității), Diesel/Benzină, cod motor original, lista distinctă de coduri motor compatibile. Mută cilindreea și puterea deja existente în Bloc motor și anexe din caracteristici în cardul comun; fără rubrici duplicate. Compatibilitățile de ani, mărci și modele rămân.
- Motor complet și Motor gol: elimină din identificarea motorului **Cod OEM** și **Cod producător**, inclusiv etapa generală după pagina specifică. La bloc, chiulasă, baie, capac, distribuție și anexe păstrează OEM/producător în configurația piesei, acolo unde sunt aplicabile; la dotări păstrează codurile individuale.
- Cod motor: rând 50/50: câmpul original stânga, cod compatibil dreapta cu +. După +, câmpul drept se golește. Sub rând, originalul este diferențiat vizual (verde, eticheta Original), iar codurile compatibile sunt chip-uri distincte, eliminabile. Se pot adăuga oricâte; normalizează spații/litere pentru deduplicare, fără a înlocui codul original. Nu transforma automat un cod compatibil în original.
- Memorare/sugestii pentru coduri de motor, cilindree și putere; folosește mecanismul de catalog existent. Memorarea unei valori ca sugestie nu înseamnă că devine compatibilă automat cu toate piesele/vehiculele. Menține relațiile marcă/model și proveniență.
- Persistență, încărcare/editare, căutare Home/Stoc, filtre motor și detaliile piesei: cod original și compatibile distincte, găsibile după oricare cod. Păstrează `engine`, `engineCode` și datele vechi; adaugă câmpuri clare și migrare idempotentă pentru date noi (de exemplu `compatibleEngineCodes`, `fuelType`, `displacementCc`, `powerKw`, sau echivalent coerent). Nu confunda motorizarea cu combustibilul. Identifică valorile vechi ale blocului în bodywork.fields: Cilindree și Putere (CP/kW); migrează în cardul comun în măsura în care valoarea/unitatea sunt neechivoce, fără a distruge originalul sau a ghici puterea. Dacă există date diferite, păstrează-le pentru verificare.
- La asocierea unei mașini/lot, salvarea ciornei, reutilizarea ultimei piese, schimbarea provenienței, import/restore și transferul componentelor, păstrează noile câmpuri, respectă editările manuale și nu scrie peste compatibilitățile proprii ale anexei.

Audit: `AddPartScreen.js` are identificationKeys/provenanceKeys și showPaint/hideGeneralCodes; motorul încă trece prin IdentificationFields/BodyworkFields și formularul general. `config/partFormRules.js` decide vopseaua doar după ID-ul subcategoriei — adaugă regula după categoria canonică motor, inclusiv în seed/inherit. `partSearch.js`, `domain/inventoryFilters.js`, opțiunile filtrelor, detaliile stocului, catalogul și schema de backup/import trebuie verificate. Nu elimina căutarea după codurile OEM ale anexelor.

## 3. Arhitectura formularelor pentru motor și anexe

În R21, `config/engineCatalog.js` are arborele aprobat, `config/engineForms.js` are o singură definiție comună (schema există doar pentru unele anexe), `forms/EngineForm.js` este rendererul, `AddPartScreen.js` este fallback general. Cerința R22: **un fișier individual de configurare pentru fiecare dintre cele 63 de anexe**, grupat în cele șapte directoare de grupe, plus configurații dedicate pentru cele șapte tipuri Motor. Componentele de UI universale rămân comune. Nu crea 63 copii de formular JSX. Exemplu orientativ:
```text
config/motor/
  motorComplet.js
  motorGol.js
  blocMotor.js
  chiulasa.js
  baieUlei.js
  capacCulbutori.js
  distributie.js
  anexe/injectie/injector.js
  anexe/injectie/pompaInjectie.js
  ...
  anexe/electricaVacuum/alternator.js
  ...
```
Fiecare fișier definește ID stabil existent, rubricile aplicabile, componente/dotări/flags și eventualele reguli specifice. Rendererul citește aceeași configurație în flux standalone și inline în ansamblu. Păstrează un registry/facade compatibil pentru `engineSchema`, `engineSlots`, `engineRoots`, `coreSlots`, turboModes și consumatorii existenți. Toate tipurile — chiar și cele cu schema minimă — au propria config. Păstrează grupurile/identificatorii/denumirile aprobate din R20/R21 (2 intrări, 7 tipuri Motor, 7 grupe Anexe, 63 frunze Anexe cu distribuția 7/16/13/15/4/3/5). Nu schimba pictogramele aprobate. Nu inventa dotări sau caracteristici noi pentru anexele care urmează să fie verificate individual; păstrează configurațiile specifice deja aprobate (ex.: turbo single/bi/tri/quad, componente alternator, EGR etc.). Configurațiile minime pot folosi numai câmpurile comune.

## 4. Motor complet — prezentare compactă și adăugare inline

(1) Cardul identificare motor de la secțiunea 2. (2) În loc de cardul Caracteristici înalt, fără titlu redundant, DOAR două bife pe **același rând**: [ ] Capac culbutori | [ ] Baie ulei. Menține cheile de flags existente și valorile salvate; nu crea componente duplicate. (3) Card compact pentru Anexe motor.

**Navigare în card**: șapte butoane în grid de 3 coloane, pictograme reale existente, etichete scurte dar clare, număr indexat din piesele adăugate pe grupă și indicator verde când există anexe. O singură grupă deschisă odată, lista completă a anexelor acelei grupe sub grid. Bife simple lângă fiecare piesă. Un singur buton **Adaugă piesa** (Adaugă piesele dacă mai multe sunt bifate), fără a deschide altă pagină pentru fiecare selecție. Bifarea a 2–3 piese și apăsarea o singură dată creează carduri de editare sub grupă, în aceeași pagină. Bifele de selecție temporară se golesc după adăugare; nu crea duplicate la re-render sau comutarea grupei. Permite adăugarea unui exemplar suplimentar al aceluiași tip (ex. injectoare cu coduri/QR diferite).

Cardul unei anexe selectate (renderer comun, modul assembly child):
```text
Anexe motor — Injecție
[✓] Injector   [✓] Pompă tandem   [ Adaugă piesele ]
--------------------------------------------------
▼ Injector  · Inclus                         [×]
[ Cod OEM           + | Cod producător   + ]
[ Cod QR                                | scan ]
[ Cameră      | Galerie/Adaugă poze | Atașează poze ]
[ Alte detalii / rubrici specifice configurate ]
[ Preț / monedă        | Cantitate ]
[ Locație (compactă / extindere, existentă) ]
[ + Compatibilități proprii (opțional, expandabil) ]
[ Confirmă detaliile ]
> Pompă tandem · Inclus
```
Exemplu de layout, nu limitare de câmpuri: folosește mecanismele actuale QR, cameră, galerie, citire QR din galerie, asociere fotografii ale ansamblului (selectezi numai pozele corecte) și compactează unde e necesar. Input-urile rămân în card, scannerul/camera pot folosi modalul lor normal. Codurile și fotografiile completate se salvează în draft-ul ansamblului, nu se pierd la închidere/revenire/egalizarea grupei, apasă Confirmă sau revenire controlată. Deschide/editează cardul compact fără navigarea la AddPartScreen ca pagină nouă pentru o anexă adăugată din Motor complet; numai o anexă deschisă odată. După confirmare rămâne un rând rezumat (nume, cantitate/preț, indicator completare; chevron pentru redeschidere). X pentru retragere, cu confirmare dacă are date/este deja în stoc sau asociată. Păstrează funcțiile actuale de selectare din stoc și scanare/asociere piesă existentă, fără să le pui ca 3 butoane mari la fiecare bifă; folosește acțiune compactă acolo unde e cazul. Nu crea o a doua înregistrare când asociezi o piesă existentă.

Identificarea mașinii, anul, codul motor de proveniență, cilindreea, puterea, combustibilul, lotul/mașina sunt preluate de la motor ca date sursă. **Nu presupune că o anexă este compatibilă cu toate codurile compatibile ale motorului.** Compatibilități proprii, opțional: confirmare explicită „Preia codurile compatibile ale motorului” (utilizatorul confirmă că sunt aplicabile anexei); adaugă/elimină coduri și alte mărci/modele/ani doar pentru anexă cu aceleași controale compacte. Codul motor de proveniență este distinct de compatibilități. Nu sincroniza automat o editare a listei părintelui peste lista confirmată individual. Nu completa coduri OEM sau prețuri necunoscute de la părinte.

Păstrează identitatea fizică (ID/QR/slot), cantitatea, prețul și moneda, locația, pozele, starea, proveniența și posibilitatea de a vinde/detașa individual sau pachet. Păstrează totaluri pe monede și calculul cantitate × preț unitar, fără dublarea prețului și fără conversii implicite. Pentru exemplare identice păstrează modelul existent unități/batch; când QR/cod/poză/locație diferă, fiecare fizic are ID și QR propriu și poate fi adăugat separat. Nu salva două unități fizice cu același QR. Nu schimba politica QR (opțional la copil acolo unde era permis), păstrează validarea și verificarea cu stock, drafts, parent, alte intrări pending. Păstrează mecanismul tranzacțional `applyAssemblyPlan` și sold/return/transfer; UI inline trebuie să editeze același plan, nu să scrie în stoc înainte de confirmarea ansamblului.

**Regulă transversală pentru ORICE ansamblu**: în formularul deschis pentru o componentă cu categorie și subcategorie deja stabilite (inclusiv caroserie față completă/hayon), nu afișa din nou cardul mare cu categoriile principale sau butonul Adaugă categorie. Ascunderea este dependentă de context (assembly-child/slot stabilit), nu globală; la AddPart standalone se păstrează catalogul. Păstrează restul funcțiilor. Pentru moment inline complet aprobat pentru anexele motorului și componentele specifice de mai jos, nu rescrie ansamblurile de caroserie.

Fișiere de audit: `forms/EngineForm.js` (expanded, repeatable, button), `components/AssemblyEditor.js` (useAssemblyEditor/openSlot, seed, renderPart), `AddPartScreen.js` (plan, isAssemblyChild, categoryGrid), `components/AssemblyCommercialFields.js` (QR/preț/locație/totaluri), `domain/ensemble.js`, `domain/engineSales.js`. În prezent injectorul fără schema specifică cade în formularul general cu categoriile; aceasta este cauza vizuală confirmată.

## 5. Motor gol — aprobat, fără anexe

- Exact același card de identificare motor ca Motor complet, fără cod OEM/producător/vopsea/culoare; aceleași câmpuri și compactare.
- Pe un singur rând două bife: Capac culbutori și Baie ulei. Fără cuvântul Conține în eticheta vizuală, păstrează cheile existente. Fără formulare individuale bloc/chiulasă/baie/capac, fără grupe anexe. Păstrează starea bifelor la editare și comportamentul stabilit.
- Verificat/Neverificat compact (standard comun tuturor subcategoriilor), observații. Fotografii, QR, preț, locație rămân în formularul general, un singur flux.
- Motorul gol se prezintă ca o singură piesă în stoc, fără a expune automat bloc/chiulasă/capac/baie în subcategoriile lor. Nu distruge modelul intern de core slots implicite care asigură vânzarea parțială; păstrează `motor-bloc`, `motor-chiulasa`, `motor-capac`, `motor-baie` și logica R20/R21. Dacă se vinde chiulasa sau blocul, opțiunea de transfer al componentelor rămase în De postat rămâne. Vânzarea numai a capacului/baiei nu obligă transferul restului. Motor complet: păstrează vânzare motor gol, chiulasă, bloc, motor gol + accesorii selectate, pachet și anexe individuale.

## 6. Bloc motor și anexe

- Cilindree și putere se găsesc în identificare motor, nu duplicate în caracteristici.
- În lista comună **Bloc și anexe**, adaugă/mută **Baie ulei** și **Piston cu bielă** ca bife simple, exact ca celelalte dotări. La bifare se extinde cardul compact cu detaliile necesare, coduri proprii, poze atașare etc.; fără două butoane separate suplimentare într-un card Componente la final.
- Păstrează Piston, Bielă și Piston cu bielă ca opțiuni distincte (set și separat, conform R20). Permite exemplare suplimentare, cu cod/QR/poze/etc. proprii, fără suprascriere. Modifică numai UI; respectă sloturile și rolurile de ansamblu `baie-bloc`, `set-piston`, `piston-set`, `piston-set-piston`, `piston-set-biela`. Nu reprezenta simultan aceeași piesă ca dotare și child fizic separat; render din același plan/backing data. Păstrează funcția de vânzare/descompunere set.

## 7. Chiulasă și anexe — Motor V pe fiecare componentă

Problemă raportată: la Motor V, la final apare card Componente cu două butoane „Chiulasă și anexe · Stânga” / „Chiulasă și anexe · Dreapta”, care deschid formulare separate. Elimină acest card separat.
- Motor V nebifat: fiecare componentă are formularul unic normal, fără poziții laterale suplimentare.
- Motor V bifat: **la fiecare componentă bifată din listă, inclusiv Chiulasă însăși și anexele, afișează două checkbox-uri Stânga și Dreapta pe același rând**. Una sau ambele sunt permise; la bifarea Stânga apare direct sub ea cardul de coduri și poze pentru stânga, la Dreapta apare un al doilea card separat. Carduri clare, stivuite pentru a nu înghesui codurile; păstrează adăugarea de exemplare unde există. Exemplu:
```text
[✓] Motor V
[✓] Electrovalve VANOS/VVT
    [✓] Stânga        [✓] Dreapta
    STÂNGA
    [ Cod OEM +        | Cod producător + ]
    [ QR ]     [ Cameră | Galerie | Atașează ]
    DREAPTA
    [ Cod OEM +        | Cod producător + ]
    [ QR ]     [ Cameră | Galerie | Atașează ]
    [ Copiază detaliile tehnice din stânga ]
[ ] Motor Valvetronic
...
```
- Codurile, QR, fotografiile, cantitatea, compatibilitățile, observațiile și celelalte detalii aplicabile sunt independente per parte. Permite copierea manuală a detaliilor tehnice de la una la alta în ambele direcții (inclusiv completarea codurilor). Nu copia automat QR, ID, poziție, fotografii, apartenență la ansamblu sau preț/cantitate proprie; fotografiile se asociază explicit. Confirmă dacă s-ar înlocui date existente. O parte bifată nu bifează automat cealaltă.
- Nu dubla reprezentările fizice: `engineSlots` R21 are `banc-Stânga`/`banc-Dreapta`; păstrează legăturile existente sau mapează explicit datele băncii/role, fără recrearea ID-urilor. La editarea unei chiulase V vechi, afișează datele din ambele bănci inline pe componentele corespunzătoare, nu pierzi date, nu creezi o a doua piesă, nu schimbi QR-uri. Dotările fără parte atribuită nu se mută ghicit; cere confirmarea utilizatorului dacă este necesar. La debifarea Motor V, a unei părți sau componente care are date/piesă fizică, conservă în draft și cere decizie explicită înainte de detașare/ștergere; nu goli silențios. Păstrează poziția distingibilă pentru stoc/căutare/sell/draft/retur.

## 8. Baie ulei și anexe

- Caracteristică existentă „Din două bucăți”. Nebifată: numai dotările normale, cum ar fi Senzor nivel ulei.
- Bifată: în ACELAȘI card Dotări, apar lângă senzor două bife noi: **Semibaie superioară**, **Semibaie inferioară**. Fiecare bifă extinde exact același tip de rubrici compacte ca senzorul (coduri proprii, plus coduri, poze cameră/galerie/asociere, QR și alte detalii aplicabile), fără deschiderea altui formular. Se pot selecta una sau ambele; dacă lipsește o parte, păstrează starea reală și regulile ansamblului, nu crea automat o semibaie.
- Elimină butoanele separate Semibaie superioară/Baie inferioară din Componente la final. Păstrează senzor nivel ulei și caracteristica Tracțiune; nu elimina câmpuri necerute.
- `engineSlots` existent folosește IDs `baie-sus`, `baie-jos`; UI inline redă aceleași piese/legături, fără a dubla în dotări. Datele deja introduse în formele separate trebuie vizibile și editabile inline, cu ID/QR intact. Debifarea flagului sau a unei părți nu șterge datele/piese reale fără confirmare.

## 9. Capac culbutori și anexe

Aplică exact regula Motor V de la chiulasă: după bifarea Motor V, fiecare componentă bifată (inclusiv capacul în sine și dotările aplicabile) primește bife Stânga/Dreapta, cu card independent pentru fiecare parte și copiere manuală de detalii tehnice (nu QR/poze). Fără butoanele de bancă separate la final. Motor V nebifat: formular normal fără poziții. Păstrează dotările aprobate (ex. conține bușon ulei) și datele vechi; nu inventa o listă nouă de anexe acum. Păstrează legăturile banc-Stânga/Dreapta și poziția fizică la editare, vânzare și retur.

## 10. Criterii de implementare, siguranță și testare

Modularizează UI comun + config per tip, păstrează logica de domeniu și contractele datelor. Fără redesign general al aplicației, noi pictograme sau pierderi de date. Nu rescrie inutil fișierele caroseriei.
- Audit înainte de modificare: compară HEAD, rulează `npm test` în repository complet. Folosește testele R21 ca baseline; nu scoate/relaxa aserțiuni valide ca să obții verde. Actualizează testele de ecran doar dacă UI aprobată s-a schimbat, păstrând același comportament.
- Teste R22 pentru fiecare caz, cel puțin:
  1. 70 frunze Motor/Anexe în catalog cu aceleași ID-uri și pictograme, 63 configurații individuale, schema comună funcționează pentru fiecare; R21 fresh/upgrade stock gol și vechi.
  2. Identificare comună: marcă/model dependent, ani compatibili multi, cod original, + coduri multiple unice, eliminare, memorare/sugestii, salvare/ciornă/editare/backup restore și căutare/filtru după oricare cod; păstrează cilindree/kW vechi, propagare la copil unde aplicabilă. Motor complet/gol fără OEM/producător și vopsea/culoare; celelalte motor/anexe fără vopsea/culoare; OEM/producător individual rămân. Caroserie: bara față și minimum capotă, hayon, ușă, faruri/carenaj, verifică layout compact și reguli existente, coduri/poze și câmpuri neafectate.
  3. Motor complet: 7 grupe compacte, bifare simultană Injector/Pompă tandem, un click Adaugă piesele pe aceeași pagină, cardurile în jos, comutare grupă, colaps/revenire fără pierderi, repetare injector cu QR separat, QR duplicat respins, camera/galerie/atașarea unei selecții de poze, editare/același ID. Compatibilități nepreluate implicit, preluare confirmată și editare independentă. Preluare proveniență și specificații, preț/cantitate/locație/totals; asociere din stoc fără duplicare; anulare ansamblu fără a scrie piese neconfirmate.
  4. În AddPart standalone catalogul apare normal; în formularul copil deja configurat din Motor complet și din ansambluri caroserie, catalogul principal este absent. Coduri QR, poze, preț, locație și funcțiile existente rămân.
  5. Motor gol: doar bife capac/baie, aceleași date de identificare și verificare; fără anexe în formular/stoc separate; vânzarea bloc/chiulasă și transferul opțional De postat, vânzarea capac/baie fără transfer obligatoriu.
  6. Bloc motor: baie și piston cu bielă ca bife inline, set și separat, repetare; salvare/editare/retur/detașare și relații intacte.
  7. Chiulasă V și Capac V: selectează una sau ambele părți pentru fiecare componentă, cod/poze/QR independente, copie tehnică fără QR, comutare V și anulare cu date păstrate, upgrade al pieselor existente cu sloturi bancă; fără butoane separate la final. Motor non-V funcțional. Testează vânzare separată stânga/dreapta.
  8. Baie din două bucăți: senzori + bife semibăi, o parte sau ambele, editare date vechi, fără duplicate/QR pierdute; scoaterea unei bife nu șterge fizic piesa fără confirmare.
  9. Vânzările R20/R21 de motor complet/gol, bloc, chiulasă, accesorii, restul De postat și retururile funcționează cu aceleași legături; arhiva, stocul și backup-ul existente nu se resetează. Toate testele complete trec (inclusiv testele de ecran cu React). Verifică layout la lățime reală 320–430 dp, tastatură, scroll, butoane mici dar apăsabile, fotografii/QR prin modal și revenire la card.
- Raportează fișierele modificate, număr teste trecute, eventuale limitări, SHA commit. Dacă întâmpini ambiguități de migrare, păstrează datele și nu ghici. Nu prezenta planul ca implementat până când codul este schimbat și verificat.
- Acest document este instrucțiunea completă pentru Codex, nu un patch de aplicat. Implementarea efectivă necesită refactorizarea și testarea în repository; build-ul va fi cerut separat.
