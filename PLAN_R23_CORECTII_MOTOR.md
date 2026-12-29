# PLAN R23 — Corecții Motor și anexe, compatibilități, partajare WhatsApp

## 0. Stadiu și bază de implementare

Proiect: KOW Auto Parts. Branch: `codex/plan-modificari`.

Planul reține **toate modificările aprobate în discuțiile de testare de după R22**, inclusiv ultima cerință privind memorarea codurilor motor. Nu reprezintă un build și nu autorizează merge în main.

Bază verificată: R22 la `afe075c369524282b81eed761e93c645dd90b2f8`, urmat de commitul deja publicat `57377eeb3c378ec70e6c1df95e5265475cf6c46e` pentru memoria codurilor motor.

- [x] Memorie bidirecțională a codurilor motor, cu confirmare, implementată în commitul de mai sus. Se păstrează și se testează integrarea.
- [ ] Toate punctele 1–8 de mai jos: de implementat.
- [ ] Testare completă de regresie și verificare pe ecrane înguste după integrarea întregului R23.

Nu se reimplementează R22 de la zero. Se păstrează structura modulară deja existentă, ID-urile categoriilor/pieselor și pictogramele aprobate. Nu se șterg date reale, nu se resetează stocul și nu se schimbă schema QR. Nu se lansează build/export/merge fără cererea explicită a utilizatorului.

## 1. Identificare: corecții de layout și compactare generală

### 1.1. Cardul se extinde după conținut

Problema observată pe telefon: cardul „Identificare motor complet” nu cuprinde corect toate câmpurile, marginea se termină peste text, butonul pentru marca/modelul compatibile rămâne parțial în afara cadrului. Codul motor compatibil are textul tăiat pe două rânduri. Se vede și o separare neintenționată a bifelor de sub card.

Cerințe:
- Înălțime naturală, determinată de conținut, nu fixată artificial; eliminarea limitelor sau poziționărilor care comprimă conținutul. Fără suprapuneri, tăieri, borduri traversând textul sau zone interactive în afara cardului.
- Fundalul, conturul și cardul cromat trebuie să cuprindă inclusiv sugestiile de completare, listele dinamice, codurile, compatibilitățile și bifele.
- Păstrarea designului KOW (fundal negru, carduri deschise, margini rotunjite, culoare verde pentru confirmare).
- Repararea componentei comune, nu workaround exclusiv pentru Motor complet. Aplicare peste tot unde același defect este prezent, inclusiv Motor gol, Bloc motor, Chiulasă, Baie ulei, Capac culbutori, Distribuție, anexele individuale și formularele Caroserie și exterior (respectând câmpurile specifice fiecărui formular).
- Numai câmpurile existente și relevante pentru subcategorie: fără reintroducerea culorii/codului vopsea în Motor și anexe, fără cod OEM/producător pentru motorul complet/gol dacă au fost deja eliminate și fără eliminarea codurilor OEM/producător din anexele la care sunt necesare.

### 1.2. Identificare motor compactă

Dispunere pe rânduri, cu spațiere uniformă:
1. Marcă | Model.
2. An fabricație | Ani compatibili.
3. Cilindree | Putere și unitatea kW/CP.
4. Diesel | Benzină.
5. Cod motor original | Cod compatibil + butonul „+”.
6. Lista codurilor deja introduse.
7. Compatibilități marcă/model și ani.
8. Numai pentru Motor complet și Motor gol: Capac culbutori | Baie ulei (vezi 1.3).

„Cod compatibil” trebuie să încapă în câmp; eticheta de accesibilitate rămâne explicită. Codul motor original este afișat distinct, de exemplu un chip cu etichetă „Original” și text verde. Codurile compatibile sunt chipuri compacte, fiecare având X pentru eliminare. Toate sunt aliniate, cu rânduri suplimentare automate când nu mai încap; niciun text nu trebuie să fie tăiat, iar originalul nu se confundă cu compatibilitățile.

Exemplu vizual textual (date de test, nu omologare tehnică de compatibilitate):
```
| VW                  | Passat B6          |
| 2006                | 2005–2008          |
| 1968                | 125       kW       |
| Diesel              | Benzină            |
| BMR                 | Cod compatibil  +  |
| Original · BMR   BKP ×   BKD ×           |
| + Marcă și model compatibile             |
| ☑ Capac culbutori    ☑ Baie ulei         |
```

Norme: comparare fără diferențe de majuscule/spații; nu se admit dubluri și nici originalul în lista codurilor compatibile. Toate modificările respectă datele deja salvate. Textul și controalele cresc natural pe ecrane înguste sau cu font mărit, fără a ascunde controalele.

### 1.3. Bifele Capac culbutori și Baie ulei

În Motor complet și Motor gol mută bifele în interiorul cadrului de identificare, la final, pe același rând. Textul afișat este doar „Capac culbutori”, respectiv „Baie ulei”; fără prefixul „Conține”, fără card suplimentar gol, fără două linii plutind pe fundalul negru. Păstrează cheile existente ale flagurilor (`Conține capac culbutori`, `Conține baie ulei`) și semantica de stoc/vânzare; modificarea este de prezentare, nu schimbare a componenței motorului.

Zone de audit: `components/SpecialFormFields.js` (FormCard, IdentificationFields, FormCheckbox), `components/FieldPair.js`, `components/EngineIdentificationFields.js`, `components/SmartInput.js`, `components/Chrome.js`, `forms/EngineForm.js`, `forms/caroserie/BodyworkFields.js`, `AddPartScreen.js`. Identifică efectiv cauza de layout; nu suprapune manual alte borduri.

## 2. Pictogramele grupelor de anexe

În Motor complet se păstrează grila cu trei coloane și **exact pictogramele aprobate și deja existente**. Pe telefon, în tile se vede fotografia și „0 buc.”, dar lipsește numele. Nu se generează alte imagini.

Fiecare tile are, în interiorul aceluiași buton, în ordine:
- imaginea locală a grupului, afișată integral (contain);
- denumirea grupului, lizibilă, pe maximum două rânduri unde este posibil;
- numărul anexelor fizice disponibile/adăugate (`0 buc.`, `1 buc.` etc.).

Grupele, cu denumirile din catalog:
1. Injecție
2. Admisie și evacuare
3. Electrică și vacuum
4. Răcire și ungere
5. Fulii, role și întinzătoare
6. Suporți și anexe
7. Alte anexe motor

Butonul rămâne pătrat și egal cu celelalte; rezervă explicit spațiu pentru imagine, nume și număr. Ajustează proporția înălțimii imaginii (actuala imagine poate ocupa din zona textului), nu elimina denumirea pentru a păstra fotografia mare. Asigură lizibilitatea numelui pe dispozitivele mici, fără a trunchia denumirile lungi; dacă este necesar, permite adaptarea înălțimii tuturor tile-urilor în mod uniform. Textul este în interior, nu etichetă externă. Păstrează aria de apăsare și etichetele de accesibilitate. Corectează componenta reutilizabilă pentru orice altă grilă care are aceeași problemă, fără a strica cele deja corecte.

Zone: `forms/EngineAnnexGroups.js`, `components/CategoryTile.js`, `components/RubyControls.js`, `components/PartArt.js`, `config/engineCatalog.js`.

## 3. Editarea anexelor în Motor complet: compactă, intuitivă

Păstrăm modelul R22: se deschide grupa în aceeași pagină, se aleg anexele principale, se apasă „Adaugă piesa/piesele”, iar sub listă se extinde formularul necesar. Fără navigare prin AddPartScreen ca și cum s-ar publica o piesă separată, fără repetarea categoriilor generale și fără pierderea draftului.

### 3.1. Starea butoanelor și confirmarea
- Elimină sufixul „· Inclus” din butoanele anexelor. Numele anexei este suficient.
- Anexă neconfigurată: alb, stil normal.
- Butonul anexei apăsate, cu formularul deschis sau detalii în curs: roșu vizibil (culoarea roșie KOW), ca utilizatorul să știe care piesă editează.
- După apăsarea cu succes pe „Confirmă detaliile”, butonul anexei devine verde, editorul se poate restrânge.
- Butonul „Confirmă detaliile” propriu-zis este verde, distinct de celelalte controale.
- La redeschidere, butonul indică activitatea de editare cu roșu; dacă sunt modificate detalii, rămân neconfirmate până la o nouă confirmare. La închiderea fără modificări a unui exemplar deja confirmat, se poate reveni la verde.
- Starea se gestionează la nivel de exemplar/ID, nu la nivel de tip de anexă sau poziție de array. Păstrează confirmările când se schimbă grupa, când se adaugă mai multe exemplare ori la revenire într-o ciornă. Anexele salvate anterior sunt tratate ca existente/confirmate până la editare. Nu marca drept confirmat un formular care a eșuat la validarea QR/prețului.
- Înainte de salvarea finală semnalează detaliile încă neconfirmate dacă există; nu arunca modificările și nu impune completarea unor rubrici opționale. Nu bloca deschiderea unui motor istoric numai pentru că nu avea metadate de confirmare.

### 3.2. Preț, monedă și cantitate
- Prețul individual, selectorul Lei/€ și cantitatea sunt pe **un singur rând** compact, utilizabil cu degetul, fără titlul mare separat „Cantitate exemplare identice”.
- Rubrica prețului și cantitatea au etichete/placeholder clare; valoarea implicită 1 se păstrează, plus/minus rămân funcționale; monedele se diferențiază vizibil.
- Păstrează prețul individual și cantitatea separat în date, totalurile existente, validarea numerică, regulile de exemplare identice și unicitatea QR. Nu transforma un grup cu un singur QR într-un fals stoc cu mai multe QR-uri.
- Păstrează codurile OEM/producător, QR, observatii, caracteristici/dotări specifice, butoanele pentru fotografii și „Asociază poze”. Nu adăuga câmpuri fără nevoie.

### 3.3. Locația se moștenește de la Motor complet
- Elimină cardul de locație din formularul anexei **cât timp este parte din Motor complet**. Piesele respective stau fizic unde este motorul.
- Locația motorului este sursa de adevăr și se transmite anexelor, inclusiv câmpurile structurate: Depozit/Afară/Pe mașină/Altă zonă, raft, coloană, nivel, detalii, identificator locație pe mașină. Fără locații contradictorii sau câmpuri vechi rămase când se schimbă tipul de locație.
- La publicare și la editarea/mutarea ulterioară a motorului, toate anexele sale încă atașate se actualizează în aceeași tranzacție, inclusiv componentele imbricate unde este cazul. În stoc, detalii și filtre locația arătată este reală, nu doar o etichetă vizuală.
- Dacă anexa se vinde/detașează sau ajunge în „De postat”, păstrează ultima locație reală ca valoare proprie, apoi poate fi modificată independent. O anexă adăugată separat, neatașată la motor, păstrează cardul propriu de locație.
- Păstrează comportamentul deja aprobat pentru ansamblurile de turbine (o locație pe ansamblu). Nu extinde această regulă la față completă sau alte ansambluri unde piesele au în mod intenționat locații diferite.

Zone: `forms/EngineAnnexGroups.js`, `forms/EngineSlotRows.js`, `forms/EngineInlinePart.js`, `components/AssemblyEditor.js`, `components/AssemblyCommercialFields.js`, `domain/ensemble.js`, `domain/partLocation.js`, `domain/adminInventory.js`, `App.js`. Nu duplica editorul și nu dubla rândurile fizice din stoc.

## 4. Pompă injecție / înaltă presiune

În formularul pompei de injecție, la „Componente disponibile”, elimină opțiunea redundantă „Pompă”. Rămân numai:
- Regulator debit;
- Regulator presiune.

Modificarea este în schema comună `config/motor/anexe/injectie/pompa_injectie.js` și este valabilă peste tot: formular individual, Motor complet, editare etc. Pompa însăși rămâne piesă principală, cu toate rubricile de identificare/comerciale.

Nu șterge categoria pompei, nu renumerota ID-uri și nu elimina datele istorice asociate opțiunii redundante. Dacă există date salvate pe acea opțiune veche, păstrează-le auditabil și accesibil pentru editare/istoric fără a mai oferi checkboxul redundant pentru anunțuri noi. Nu transforma automat componenta istorică într-un nou exemplar fizic.

## 5. Compatibilități și identificarea completă a anexei din motor

**Această cerință înlocuiește regula R22 conform căreia compatibilitățile motorului se preluau numai manual după o confirmare separată.**

### 5.1. Preluare automată
Când utilizatorul adaugă o anexă în formularul Motor complet, chiar înainte de publicare editorul anexei preia automat de la motor:
- marca, modelul, anul de fabricație și anii compatibili ai motorului;
- codul motor original și toate codurile motor compatibile;
- motorizarea, cilindreea, puterea, combustibilul și kilometrajul, dacă sunt completate;
- lista suplimentară de mărci/modele compatibile și anii lor specifici (punctul 6);
- proveniența reală și locația comună acolo unde este cazul.

Se elimină butonul/fereastra „Preia codurile compatibile ale motorului” și orice bifă intermediară care cere confirmare pentru aceste valori deja introduse de utilizator pe motor. Nu se cere să le reintroducă pe fiecare anexă. Nu confunda această preluare directă, aprobată expres, cu **sugestiile din memoria aplicației** (punctul 9), care în continuare necesită confirmare.

În „Compatibilități proprii” afișează codul original distinct, toate valorile preluate, plus posibilitatea de a adăuga coduri/ani/mărci-modele suplimentare specifice anexei. Nu copia codul OEM al motorului, prețul, QR-ul, fotografiile sau detaliile comerciale ale altei piese. Fiecare exemplar are propriile valori comerciale și imagini.

Exemplu de test, nu declarație de compatibilitate mecanică:
Motor VW Passat B6, 2006; ani compatibili 2005–2008; original BMR; compatibile BKP/BKD; kilometraj 180.000 km; utilizatorul a adăugat și o pereche Audi A3 cu anii selectați.
- Injectorul adăugat în motor trebuie să preia toate aceste câmpuri.
- Dacă i se adaugă un cod compatibil suplimentar, acesta se păstrează pe injector; nu îl adaugă automat la motor sau la toate celelalte anexe.
- La căutarea în stoc după BKD se poate găsi injectorul compatibil, nu doar motorul.
- Nu se deduc compatibilități tehnice din simpla existență a unei mărci sau din alte motoare neconfirmate.

### 5.2. Persistență, propagare și date istorice
- Persistă câmpurile efective ale anexei conform structurii de date existente (`engineCode`, `compatibleEngineCodes`, `compatibleYears`, `compatibilities`, `engine`, `km`, `displacementCc`, `power`, `fuelType` etc.). Nu rezolva numai etichetele de afișare. Datele trebuie să fie disponibile și când se deschide direct anexa din stoc.
- Distinge datele preluate de la părinte de completările proprii ale anexei; de exemplu prin metadate de proveniență a câmpurilor sau separarea listelor de bază și suplimentare, cu o proiecție comună a valorilor efective. Implementatorul alege schema compatibilă cu R22, fără pierderi de date.
- La modificarea motorului propagă noile detalii de bază către anexele încă atașate și păstrează completările lor proprii. Dedupează codurile, anii și perechile marcă/model/an; nu duplica originalul în lista de coduri compatibile. O valoare proprie nu se șterge pentru simplul fapt că a fost anterior identică cu o valoare a motorului.
- Pentru anexele existente/vechi care nu arată anii și codurile compatibile, completează lipsurile din motorul părinte. Migrarea este idempotentă, fără resetare, fără recrearea anexelor, fără schimbarea QR sau ID și fără mutarea altor date. Dacă nu se poate determina originea unor valori istorice în mod cert, păstrează valorile existente; nu inventa proveniență. O piesă cu proveniență proprie deja documentată nu trebuie să piardă acea informație.
- Verifică și anexele asociate din stoc sau prin scanare QR, nu numai cele create inline.
- Relația părinte/copil, cantitatea, prețul, pozele, codurile OEM/producător, QR-ul, starea, locul fizic și istoricul de vânzări rămân coerente. Nu crea o a doua înregistrare fizică pentru aceeași anexă ca să apară separat în căutare.

### 5.3. După vânzarea motorului gol
Când se vinde motorul gol dintr-un motor complet și utilizatorul a ales să trimită anexele rămase în „De postat”:
- fiecare anexă ajunge ca propria ciornă cu toate datele de identificare ale motorului, inclusiv original, compatibilități, anii, marca/modelul, km, cilindree, putere, combustibil, proveniență și ultima locație;
- păstrează completările specifice acelei anexe, codurile OEM/producător, cantitatea disponibilă, QR rezervat/existent, prețul și fotografiile sale;
- căutarea, afișarea, partajarea și publicarea ulterioară folosesc aceleași valori; ciorna nu mai depinde de motorul care nu este disponibil în stoc;
- dacă utilizatorul vinde doar capacul sau baia, nu forța detașarea automată a tuturor resturilor. Păstrează regulile validate anterior pentru motor gol/complet, bloc, chiulasă și vânzări parțiale. Nu modifica retroactiv vânzările deja înregistrate.

Zone de lucru: `domain/engineIdentification.js`, `domain/ensemble.js` (inheritAssemblyValues, applyAssemblyPlan, linkAssemblyPart, detachAssemblyPart, sellEnsemble), `domain/engineSales.js`, `components/AssemblyEditor.js`, `forms/EngineInlinePart.js`, `forms/EngineSlotRows.js`, `AddPartScreen.js`, `DePostat.js`, `PartDetailsScreen.js`, `partSearch.js`, `domain/inventoryFilters.js`, migrarea și tranzacțiile din `storage/snapshot.js`.

## 6. Compatibilități marcă și model cu ani proprii

La adăugarea unei compatibilități marcă/model, trebuie să se poată selecta și anii compatibili pentru acea pereche, prin selectorul multiselect deja utilizat în aplicație. Păstrează fluxul compact și alegerea mai multor ani 2000–2030 (inclusiv valorile istorice deja salvate), fără a înlocui anii globali ai piesei.

Structură exemplu:
```js
compatibilities: [
  { id: 'a', make: 'Audi', model: 'A3', years: ['2005', '2006'] },
  { id: 'b', make: 'Skoda', model: 'Octavia 2', years: ['2007', '2008'] }
]
```
Numele câmpului poate fi adaptat convențiilor actuale dacă există deja reprezentare echivalentă; folosește un singur format canonic. Nu asocia anii Audi modelului Skoda sau invers. Nu extinde un set de ani discontinuu la un interval care conține ani neselectați. Perechile istorice fără ani rămân valabile, fără completare inventată.

Card compact: marcă/model pe același rând, selectorul anilor în cadrul perechii și eliminare pereche. Se poate modifica oricare pereche fără schimbarea celeilalte. Dacă se schimbă marca/modelul perechii, nu transfera automat anii deja selectați către alt vehicul fără confirmare/revizuire. Se folosește componenta comună peste tot unde există compatibilități marcă/model.

Datele sunt salvate și recuperate din backup, afișate corect în stoc, detalii, WhatsApp și anexele care le moștenesc. Căutarea/filtrarea după marcă/model/an respectă asocierea anilor cu modelul; nu crea un produs cartezian fals între perechi.

Zone: `components/CompatibilityFields.js`, `components/VehicleFields.js`, `components/YearSelect.js`, `domain/years.js`, `domain/vehicles.js`, `domain/bodywork.js`, `domain/inventoryFilters.js`, `partSearch.js`, `PartDetailsScreen.js`, `domain/listing.js`.

## 7. Admisie și evacuare — separare între piese principale și dotări ale piesei

Numai în editorul de anexe al **Motor complet**, prima listă de bifare din Admisie și evacuare trebuie să conțină anexele principale. Accesoriile/dotările unei anexe se configurează după ce se deschid detaliile anexei principale, nu se amestecă în lista principală.

Păstrează în lista principală: Turbosuflantă (toate configurațiile single/bi/tri/quad), compresor mecanic, compresor electric, galerie admisie, galerie evacuare, clapetă accelerație, EGR și răcitor gaze, conducte turbină metalice, pompa și supapa aer secundar (piese independente). Nu se mută furtunurile de aer în această grupă.

Nu mai afișa ca opțiuni principale ale motorului următoarele dotări ale anexelor:
- Actuator turbină și Supapă recirculare turbo → în detaliile turbosuflantei.
- Actuator galerie admisie, clapete galerie admisie, supapă DISA și intercooler integrat în galerie → în detaliile galeriei de admisie.
- Componentele EGR/răcitor și actuator bypass → în formularul lor comun, după caz, fără duplicare.

Aceste dotări trebuie să rămână configurabile prin același sistem de check, cod și poze pentru fiecare exemplar; păstrează nivelul de detaliu deja aprobat (fără descompunerea inutilă a pieselor). Distinge clapeta de accelerație independentă de clapetele galeriei. Păstrează posibilitatea de a posta/vinde independent acele piese prin catalogul Anexe motor. Nu șterge fișierele, schemele, ID-urile lor și nu schimba cele 7 grupe/63 de subcategorii din catalogul general.

Important pentru migrare: `engineSlots()` este folosit și pentru vânzări/structură, nu doar pentru lista de selecție. Implementarea poate folosi o filtrare/prezentare specifică Motor complet și un registru de apartenență la anexa principală, fără să ascundă sau să piardă componentele deja asociate cu sloturile istorice. Dacă o supapă turbo a fost adăugată ca anexă principală în R22, trebuie să rămână accesibilă în motorul salvat și în fluxul de vânzare/detașare. Nu crea dubluri atunci când este reprezentată în noua structură.

Zone: `config/engineCatalog.js`, `config/engineForms.js`, `config/motor/anexe/admisie_evacuare/*`, `forms/EngineAnnexGroups.js`, `forms/EngineSlotRows.js`, `forms/TurboLeafFields.js`, `domain/ensemble.js`.

## 8. Partajare WhatsApp

### 8.1. Trimiterea motorului complet
Problema observată în test: la trimiterea întregului motor pe WhatsApp sunt repetate marca/modelul la fiecare anexă și prețurile individuale, inclusiv textul „Preț necompletat”; mesajul devine lung și greu de citit.

Formatul dorit:
- la început: denumirea motorului, detaliile de identificare completate, cod original, codurile motor compatibile, anii compatibili, mărci și modele compatibile cu anii fiecărei perechi, stare și observații relevante, prețul motorului/pachetului dacă este completat;
- apoi lista simplă a anexelor efectiv incluse/disponibile: **numai numele anexei și, opțional, codurile OEM dacă sunt trecute**;
- nu repeta marca/modelul, motorul, prețul individual sau mențiuni precum „Preț necompletat” la fiecare anexă. Nu introduce cod producător sau alte detalii individuale în această listă dacă se trimite motorul în întregime. Nu enumera anexe retrase/vândute/indisponibile ca fiind incluse. Nu transforma dotările imbricate într-o listă haotică de piese principale.
- Nu afișa câmpuri goale. Prețul pachetului este separat de eventualele prețuri individuale salvate, care rămân disponibile în aplicație. Nu divulga costul intern de achiziție, locația/QR interne ori date de client.

Exemplu orientativ cu valori de test:
```
Motor complet
VW Passat B6 · 2006 · Diesel · 1968 cm³ · 125 kW
Cod motor: BMR
Coduri motor compatibile: BKP, BKD
Ani compatibili: 2005–2008
Compatibilitate: Audi A3 (2005–2006)
Compatibilitate: Skoda Octavia 2 (2007–2008)
180.000 km
Stare bună
2500 RON

Anexe:
• Injector — OEM: [codul introdus]
• Pompă injecție / înaltă presiune
• Rampă injectoare
• Instalație retur injectoare
• Galerie admisie
```
Valorile din exemplu nu sunt date tehnice verificate și nu se introduc ca date implicite.

### 8.2. Trimiterea unei anexe individuale
Când utilizatorul trimite **doar o anexă** (din stoc sau selecția de componente a motorului), mesajul trebuie să descrie piesa reală, nu întregul motor:
- numele anexei și propriul preț, moneda, cantitatea dacă este relevantă, starea/observațiile completate;
- OEM și codurile producătorului completate, detaliile specifice anexei;
- marca/modelul/anul de proveniență, codul original al motorului, toate codurile motor compatibile și anii compatibili;
- **mărcile și modelele compatibile, cu anii fiecărei perechi**, inclusiv cele moștenite automat de la motor și completările proprii ale anexei;
- celelalte date de identificare relevante salvate, de exemplu motorizare, putere, cilindree, km;
- fotografiile anexei selectate, inclusiv cele asociate explicit din fotografiile generale, nu fotografiile tuturor pieselor din motor și nu cele ale anexelor nealese.

Regula este valabilă și când anexa este încă parte a motorului în stoc, și după detașare/publicare sau „De postat”. Pentru selecția mai multor piese se păstrează mecanismul de ofertă pe selecție și totalurile corecte; nu se înlocuiește selecția cu întregul ansamblu, nu se includ imagini de la alte piese. Pentru trimiterea întregului motor se păstrează opțiunea existentă de includere a fotografiilor generale. Păstrează regulile de partajare foto aprobate anterior pentru față completă și alte ansambluri.

### 8.3. Implementare partajare
Auditează `PartDetailsScreen.js` (sharePart, proiecția descendenților), `components/ShareManager.js`, `domain/listing.js` (makeListing), `services/share.js`. În R22 proiecția pentru partajare reduce datele anexei; pentru partajarea individuală folosește înregistrarea reală/snapshotul efectiv cu toate câmpurile, nu reconstitui compatibilitățile din textul descrierii. Poți separa explicit formatul „ansamblu întreg” de „piesă individuală/selecție” printr-o funcție reutilizabilă, fără a modifica semantica fluxurilor anterioare de caroserie.

## 9. Funcționalitate deja implementată: memoria codurilor motor

Commit: `57377eeb3c378ec70e6c1df95e5265475cf6c46e`.

Se păstrează implementarea și se integrează corect cu punctele de mai sus:
- după salvarea unui anunț, originalul și codurile compatibile efectiv completate formează asocieri istorice bidirecționale;
- original BMR + compatibile BKP și BKD → la introducerea BMR se sugerează BKP/BKD, la BKD se sugerează BMR/BKP, la BKP se sugerează BMR/BKD;
- codurile existente în memoria aplicației pot fi și selectate din sugestiile câmpului;
- apare mesajul „Compatibilități găsite. Dorești să adaugi aceste compatibilități salvate anterior?” cu selecție individuală, „Nu acum” și „Adaugă selectate” verde. **Nu se completează în anunț fără confirmare**. Nu amesteca memoria aplicației cu preluarea directă din motorul curent (punctul 5, automată fără a cere iar confirmarea);
- nu se propagă tranzitiv relații între grupuri distincte (A–B și B–C în alte anunțuri nu generează automat A–C);
- normalizează comparația codurilor și evită dublurile; învață din înregistrări publicate, nu din ciorne abandonate sau căutări;
- persistă în snapshotul de inventar și backup, supraviețuiește vânzării/ștergerii anunțului și repornirii; migrarea recuperează asocieri din stocul și istoricul existente;
- sugerarea reprezintă informații introduse anterior de utilizator, nu o verificare de producător privind interschimbabilitatea tehnică.

Fișiere deja modificate: `domain/engineCompatibilityMemory.js`, `storage/snapshot.js`, `components/EngineCompatibilitySuggestions.js`, `components/EngineIdentificationFields.js`, `forms/EngineInlinePart.js`, `App.js`, `tests/r23-engine-compatibility.test.mjs`, `tests/screens.test.cjs`. Nu se introduce o a doua bază de date de memorie paralelă și nu se rescrie implementarea fără motiv.

Stadiul testării la commitul de memorie: 38/38 teste din suita locală selectată (inclusiv 5 teste de memorie) trecute. Interfața și suita completă nu au fost executate local deoarece lipsesc dependențe și fișiere binare ale repo-ului în copia de lucru. Codul sursă a fost publicat și commitul verificat la capul branchului. Codex trebuie să ruleze testele complete în mediul proiectului.

## 10. Criterii de acceptare și teste R23

Actualizează testele R22 ale căror așteptări au fost schimbate explicit (de exemplu sufixul „Inclus” și cazul când injectorul nu moștena codurile compatibile). Nu elimina testele utile doar pentru a obține rezultate verzi. Adaugă teste unitare și de ecran/integrare.

### UI
- Motor complet și Motor gol, ecran îngust: 10–15 coduri compatibile, listă de mai multe perechi marcă/model/ani, sugestii active; toată zona este în card, bifele la final pe un rând, fără clipping; scroll și tastatură funcționale.
- Toate cele 7 tile-uri afișează fotografie, nume și număr în interior, cu aceeași grilă. Navigarea normală în Motor și anexe rămâne funcțională.
- Selectează Injector, apoi Pompă injecție: roșu în editare, verde după confirmarea cu succes; redeschidere, editare, schimbare grupă, revenire, două exemplare; fără „Inclus” și fără editor pierdut.
- Preț/cantitate pe un rând; Lei/€ și +/- funcționează; QR duplicat respins; confirmare fără câmpuri opționale posibilă.
- În pompă, opțiunea redundantă „Pompă” nu mai apare nicăieri la anunțuri noi; regulatoarele sunt disponibile.
- Admisie/evacuare separă dotările de piesele principale; stoc vechi cu accesorii salvate rămâne accesibil; catalogul general păstrează toate ID-urile.
- Compatibilități marcă/model cu selecții de ani independente, inclusiv anii discontinui.

### Date, stoc și vânzări
- Creează și publică motor cu informații complete, mai multe anexe, una cu compatibilități proprii. Verifică înregistrările efective din stoc, căutare după cod original/compatibil și ani, detalii, migrare după repornire.
- Asociere de anexă existentă din stoc și prin QR; ID, QR, preț și fotografii neschimbate; completare automată a informațiilor motorului.
- Editare a motorului (inclusiv coduri și ani) și mutare locație: actualizare a anexelor legate, păstrare a extraselor proprii; fără modificare a unei anexe deja detașate sau a altei piese independente.
- Vinde motor gol din complet, cu opțiunea „De postat”: fiecare anexă rămasă are toate datele reale, preț, fotografii, QR și locație. Publică o ciornă și verifică stocul. Vinde separat o anexă sau capac/baie și verifică regulile existente de vânzare și retur.
- Migrare din inventar R22 cu motor complet și copii lipsite de anii/codurile compatibile, inclusiv date vechi privind pompa și admisia/evacuarea. Rulare repetată fără dubluri sau pierderi. Testează și stoc gol.
- Memoria motor: păstrează testele 5 existente, confirmarea și selecția parțială din UI; verifică restaurarea backupului și combinația dintre moștenirea directă + sugestiile istorice, fără dubluri.

### WhatsApp
- Motor întreg: prețul motorului o singură dată, lista de anexe fără mărci/modele/prețuri individuale/placeholderuri; OEM numai când există; nu include anexe vândute.
- Anexă individuală trimisă din stoc sau din selector: toate compatibilitățile și anii lor, datele motorului, prețul ei, codurile ei, doar fotografiile selectate/asociate ei.
- Selecție parțială: nu se trimit pozele pieselor nealese; celelalte ansambluri păstrează comportamentul anterior.
- Mesajul se construiește și când unele câmpuri sunt necompletate, fără undefined, text gol repetitiv sau valori inventate.

### Finalizarea de către Codex
1. Lucrează peste commitul de memorie și păstrează toate funcționalitățile aprobate din R1–R22.
2. Rulează `npm test` în repository complet; verifică migrarea datelor și ecranele înguste, inclusiv testele de partajare.
3. Raportează testele efectiv rulate, eventualele limitări și fișierele schimbate; nu declara un build/test executat dacă nu a fost rulat.
4. Nu modifica `main` și nu porni build/export înainte de instrucțiunea utilizatorului.

