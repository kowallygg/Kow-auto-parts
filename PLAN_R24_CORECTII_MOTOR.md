# PLAN R24 — Motor complet, Motor gol și anexe motor

## 0. Stadiu și domeniu

Repository: `kowallygg/Kow-auto-parts`, branch `codex/plan-modificari`.
Bază verificată: R23, commit `eda4f800e156f133240ecce2c3af1cdeb0f9cea7`.

Acest document consemnează toate modificările aprobate în timpul testării Motor complet după R23. Este un plan în lucru, nu o cerere de implementare/build. Discuțiile următoare despre Bloc motor și anexe vor fi adăugate ulterior, la indicația utilizatorului. Paranteza despre build iOS NU face parte din R24.

Păstrează R1–R23, memoria codurilor motor, moștenirea datelor, identitatea pieselor, pictogramele existente, designul KOW și toate datele reale. Lucrul rămâne modular. Nu modifica main, nu porni build/export înainte de cererea explicită a utilizatorului. Nu reseta stocul.

## 1. Selectorul de ani — corecție generală

- An fabricație: selectare individuală a unui singur an, ca acum.
- Ani compatibili: selectare interval prin două extremități, „De la” și „Până la”. Utilizatorul alege 2005 și 2010, iar aplicația selectează automat 2005, 2006, 2007, 2008, 2009, 2010. Nu mai trebuie bifat fiecare an.
- Același an în ambele rubrici înseamnă compatibilitate cu un singur an.
- Câmpul afișat compact arată intervalul (ex. 2005–2010); în selector, toate valorile dintre capete sunt selectate automat. Se poate confirma, anula sau goli selecția; nu salva un interval cu capetele inversate sau incomplete.
- Păstrează lista de ani acceptată de sistem, inclusiv anii istorici. În datele existente rămâne lista efectivă a anilor; nu rupe formatul folosit de căutare, filtre, moștenire, detalii, backup, WhatsApp.
- Aplică în componenta comună peste tot: identificare, toate categoriile/subcategoriile, perechile suplimentare de marcă/model, motor, anexe etc. Pentru perechi, anii aparțin strict perechii respective.
- Datele istorice discontinui se afișează ca atare (ex. 2005, 2007–2009). Nu le extinde automat la 2005–2009 doar la deschidere/migrare; dacă utilizatorul editează explicit, noua selecție este un interval continuu.

Zone: `components/YearSelect.js`, `domain/years.js`, `components/CompatibilityFields.js` și toate utilizările selectorului multiplu. Nu schimba comportamentul selectorului de an fabricație.

## 2. Capac culbutori și Baie ulei sub pictogramele anexelor

Corectează R23: se elimină complet cele două bife din cardul „Identificare motor”. În Motor complet, cardul „Anexe motor” trebuie să aibă **9 pictograme, 3 × 3**, în loc de 7, cu denumirea în interior:

1. Injecție
2. Admisie și evacuare
3. Electrică și vacuum
4. Răcire și ungere
5. Fulii, role și întinzătoare
6. Suporți și anexe
7. Alte anexe motor
8. Capac culbutori
9. Baie ulei

Folosește pictogramele deja aprobate/local disponibile pentru cele două piese, nu genera altele. Păstrează grila, dimensiunile uniforme, numele și numărul lizibil. La Motor gol sunt disponibile doar cele două pictograme pentru capac și baie, una lângă cealaltă, fără celelalte șapte grupe de anexe.

**Atenție: capacul și baia NU sunt simple butoane de bifare.** După selectare se deschide editorul inline, la fel ca pentru celelalte anexe, reutilizând formularele și schema existente:
- Capac culbutori: dotările existente, inclusiv bușon ulei, Motor V, stânga/dreapta acolo unde este cazul; coduri, poze/asociere poze, QR, preț, observații.
- Baie ulei: senzor nivel ulei, din două bucăți, semibaie superioară/inferioară, cu date individuale conform formularelor aprobate; coduri, poze, QR și preț.
- Se păstrează controlul alb = neconfigurat, roșu = editor deschis/în editare, verde = detalii confirmate. Confirmarea nu depinde de completarea câmpurilor opționale. O piesă poate lipsi fizic; nu o bifa automat doar pentru că formularul a fost deschis.
- Preiau automat identificarea, compatibilitățile și locația motorului. Aceeași organizare se reutilizează unde este necesar în celelalte formulare, fără dublarea editorului.
- Folosește sloturile existente `motor-capac` și `motor-baie`. Păstrează flagurile istorice „Conține capac culbutori” / „Conține baie ulei” sincronizate cu prezența piesei; nu crea concomitent o anexă nouă și un slot implicit pentru aceeași piesă.
- Datele introduse pe capac/baie rămân salvate, inclusiv la editare și după repornire. Migrează sigur motoarele vechi care aveau doar bifa, fără a le inventa coduri sau alte date. Nu dubla piesele în stoc.
- Componentelor de bază ale motorului li se păstrează statutul de componente de bază, chiar dacă vizual apar lângă anexe. Nu publica automat capacul și baia ca anunțuri independente cât timp rămân parte din motorul gol; păstrează regula de stoc și vânzare a motorului din R22/R23. Când se vând/detașează, aplică fluxul existent. Nu calcula componenta de două ori în preț (secțiunea 9).

Zone: `forms/EngineForm.js`, `forms/EngineAnnexGroups.js`, `forms/EngineSlotRows.js`, `config/engineForms.js` (coreSlots), `config/motor/capac_culbutori.js`, `config/motor/baie_ulei.js`, `AddPartScreen.js`, `domain/ensemble.js`, `domain/engineSales.js`.

## 3. Săgeata butoanelor extensibile

În R23, butonul Injector este roșu și formularul deschis, dar săgeata indică în dreapta. Corectează componenta comună a butoanelor extensibile:

- Închis: chevron-right (›).
- Deschis: chevron-down (⌄).
- Săgeata rămâne în stânga denumirii, se actualizează automat la fiecare deschidere/închidere, independent de culoare.
- Aplică la toate anexele, „Compatibilități proprii”, celelalte butoane care extind/restrâng un formular și peste tot în aplicație unde există același model. Nu schimba săgețile de navigare normală, care duc într-o altă pagină.
- Păstrează starea de confirmare roșu/verde și datele editorului, inclusiv la schimbarea grupei. Adaugă starea de accesibilitate expanded dacă este disponibilă.

Zone: `forms/EngineSlotRows.js`, `forms/EngineInlinePart.js`, componentele comune de buton și icon (Chrome/Icon).

## 4. Preț și cantitate — corecție R23

În screenshotul de test, la injector, după introducerea QR-ului KOW-40505, în loc de selectorul de cantitate apar doar „1 buc.”. Prețul ocupă inutil mult spațiu. În R23 condiția din EngineInlinePart ascunde selectorul când există QR, când piesa este deja în stoc sau când inlineBatch nu este disponibil.

Cerințe:
- Un singur rând compact: `[Preț] [Lei] [€] [−] [Cantitate] [+]`. Butonul și câmpul numeric trebuie să fie utilizabile la lățimea unui telefon.
- Selectorul cantității apare numai pentru tipurile de anexe care pot exista în mai multe exemplare fizice identice. Cantitatea implicită 1. Înregistrarea diferențiată după cod, tip, poziție etc. se face pe exemplare separate; nu se adună senzori sau piese diferite ca și cum ar fi identice.
- Listă inițială aprobată/propusă: injectoare; conducte injectoare și alte conducte individuale; bobine de inducție; senzori motor; electrovalve; fulii, role și întinzătoare; suporți și tampoane motor; flanșe și racorduri. Folosește configurare explicită per tip/subtip, nu o regulă generală pentru toate anexele. Pentru seturi/ansambluri (ex. rampă, set de conducte, ansamblu turbine) nu multiplica automat componentele incluse în set. Configurațiile turbo single/bi/tri/quad rămân cu logica lor proprie.
- La piese în mod obișnuit unice, de ex. alternator, electromotor, pompă tandem, pompă injecție, compresor AC, etc., **nu se afișează deloc rubrica cantitate și nici textul „1 buc.”**. Cantitatea efectivă pentru un exemplar nou rămâne 1. Pentru cazuri excepționale se pot adăuga exemplare distincte prin sistemul existent, fără a transforma orice formular într-un selector de cantitate.
- Nu impune cantitatea 1 peste date istorice cu cantitate mai mare, nu distruge stocul deja existent. O asemenea înregistrare rămâne editabilă compatibil cu regulile de inventar.
- QR: păstrează identificarea individuală, unicitatea și validarea existentă. Nu ascunde pur și simplu selectorul la tipurile eligibile când se introduce un QR; dacă un exemplar are QR individual și se dorește o cantitate mai mare, oferă traseul explicit de adăugare a exemplarelor individuale/QR-uri distincte sau grup identic fără QR individual conform sistemului existent (cu confirmare înainte de eliminarea unui QR). Nu atribui același QR mai multor piese și nu șterge un QR existent automat. Nu introduce un nou sistem de QR de lot fără aprobare.
- Prețul este per exemplar; totalul folosește cantitatea fizică disponibilă; respectă Lei/€, inclusiv valorile istorice. Prețul nespecificat nu este echivalent cu zero.

Zone: `forms/EngineInlinePart.js`, `components/QuantityStep.js`, `components/AssemblyEditor.js` (inlineBatch), configurațiile anexelor, `domain/ensemble.js`, `domain/priceTotals.js`, validarea QR și testele R23.

## 5. Compatibilități proprii — numai completările proprii ale anexei

În R23 butonul afișează sub el mesajul, apoi repetă datele de identificare ale motorului (Skoda, Octavia 2, 2007, cilindree, putere), codurile/anii și perechile deja moștenite. Utilizatorul nu vrea să le vadă din nou în editorul de completări.

La extindere:
- Un mesaj verde compact: „Toate informațiile din identificarea motorului sunt actualizate automat.” / „Datele motorului sunt preluate automat.”
- Elimină rândurile care repetă marca/modelul/anul/puterea/cilindreea etc. ale motorului. Nu mai afișa în editorul de completări toate codurile, anii și perechile moștenite ca și cum ar fi valori proprii.
- Sub mesaj rămân **patru rubrici, pe două rânduri, câte două pe rând**:

```
[ Marcă ]                 [ Model ]
[ Cod motor            + ] [ Ani marcă/model ]
```

- Cod motor: cod suplimentar al anexei, cu plus pentru mai multe coduri, listă compactă și eliminare individuală. Memoria inteligentă a codurilor din R23 se păstrează; sugestiile istorice noi se adaugă numai după confirmare. Fără a înlocui originalul motorului.
- **Elimină rubrica anilor compatibili ai codului motor** din „Compatibilități proprii”. Anii din al patrulea câmp se referă exclusiv la marca/modelul adăugat. Nu crea o asociere implicită între codul din stânga și anii din dreapta. Folosește intervalul din secțiunea 1.
- Operația de adăugare marcă/model păstrează posibilitatea de a adăuga mai multe perechi, fiecare cu intervalul său. Controalele +/X rămân compacte. Nu obliga utilizatorul să introducă un cod motor suplimentar dacă dorește numai o pereche marcă/model și invers.
- Datele moștenite nu se pierd! Rămân actualizate automat și apar în stoc, căutări, filtre, WhatsApp și „De postat”. Același lucru se aplică anilor compatibili globali ai motorului, chiar dacă rubrica suplimentară de ani ai codului dispare din această fereastră.
- Folosește separarea R23 dintre datele efective/inherited și completările proprii (projectEngineAnnex/editEngineAnnex). Nu edita lista efectivă completă ca și cum ar fi lista proprie; nu copia în lista proprie din greșeală valorile moștenite. Păstrează completările istorice proprii, inclusiv eventuali ani globali proprii vechi, fără a le șterge retroactiv.
- Mesajul verde de moștenire este afișat doar când există motor părinte; formularul individual al unei anexe fără părinte trebuie să permită identificarea sa normală.

Zone: `forms/EngineInlinePart.js`, `domain/engineAnnexes.js`, `components/EngineIdentificationFields.js`, `components/CompatibilityFields.js`, `components/YearSelect.js`. Păstrează codul original distinct în datele piesei și în afișarea normală.

## 6. Admisie și evacuare — EGR și răcitor separat sau ansamblu

Păstrăm formularul comun reutilizabil, dar trebuie să permită trei moduri de adăugare:
1. Supapă EGR (separat).
2. Răcitor EGR / răcitor gaze (separat).
3. Ansamblu complet EGR + răcitor.

Motiv: la unele mașini cele două piese sunt total separate, nu un ansamblu demontabil împreună. În Motor complet trebuie să poată fi adăugate și ambele separat, cu propriile coduri OEM/producător, fotografii, QR, preț, observații, tip/compatibilități, păstrând moștenirea motorului.

Pentru ansamblu complet, utilizatorul poate selecta componentele efectiv incluse, inclusiv actuator bypass dacă există și este relevant. Se poate vinde ansamblul complet sau componentele selectate separat, folosind sistemul de ansambluri și vânzări existent; stocul și starea ansamblului se actualizează fără dubluri. Nu genera suplimentar două anunțuri independente pentru aceleași piese fizice deja în ansamblu. Păstrează accesul pieselor separate în catalogul individual Anexe motor, și în căutare prin denumirea exactă.

Păstrează ID-ul istoric `egr` și vechile înregistrări. Poți folosi variantă explicită în schema comună și nume/sloturi stabile, fără restructurare inutilă a catalogului. Datele istorice ale Supapei EGR, răcitorului și actuatorului bypass rămân editabile; nu presupune automat că toate sunt montate împreună.

Zone: `config/motor/anexe/admisie_evacuare/egr.js`, `config/engineForms.js`, catalog, editorul inline și formularul individual, `domain/ensemble.js`, căutare/partajare/vânzare.

## 7. Eliminarea bifelor redundante din propriul formular al unei anexe

În R23, pe Alternator, la „Componente disponibile”, apar și checkbox Alternator și checkbox Fulie. Selectarea anexei în sine înseamnă deja că alternatorul este piesa principală. Același defect apare la galerie etc.

Regula generală: **nu afișa piesa principală încă o dată ca bifă de componentă în propriul formular.** Păstrează doar dotările/componentele demontabile distincte. Exemple:
- Alternator → elimină „Alternator”; păstrează Fulie.
- Galerie admisie → elimină „Galerie”; păstrează clapete, actuator, intercooler integrat, senzori, DISA conform schemei.
- Pompă apă, compresor AC, pompă servodirecție, carcasă filtru ulei etc. → elimină opțiunea care reprezintă însăși piesa selectată, păstrează numai accesoriile aprobate.
- Pompă injecție → păstrează corecția R23 (fără „Pompă”, numai regulator debit și regulator presiune).
- Aplică la toate schemele anexelor, atât Motor complet, cât și formularul independent.

Nu elimina o opțiune care reprezintă o componentă reală a unui ansamblu (ex. EGR + răcitor în modul ansamblu complet) numai pentru că are un nume asemănător. Nu șterge datele codurilor, fotografiilor, ID-urilor și istoricului bifelor redundante deja folosite; păstrează-le auditabil și accesibil, migrează datele spre piesa potrivită numai dacă asocierea este neambiguă. Nu crea un al doilea exemplar fizic dintr-o bifă istorică redundantă. Păstrează stările Completă/Goală/Incomplet.

Zone: toate configurațiile `config/motor/anexe/**`, registru, editorul comun BodyworkFields/EngineSlotRows. Preferă curățarea configurării centrale, nu filtrarea arbitrară a textelor în UI.

## 8. Senzori motor cu tip identificabil + finalizare AddPartScreen

### 8.1. Senzori motor

În formularul Senzori motor adaugă selector pentru tipul concret de senzor. Nu crea o subcategorie diferită pentru fiecare.

Lista aprobată:
- Senzor poziție arbore cotit (vibrochen)
- Senzor poziție ax cu came
- Senzor presiune ulei
- Senzor temperatură ulei
- Senzor temperatură antigel
- Senzor presiune admisie (MAP)
- Senzor temperatură aer admisie
- Senzor presiune combustibil
- Senzor temperatură combustibil
- Senzor detonație
- Senzor presiune supraalimentare
- Alt senzor (+)

**Nu include Senzor presiune carter** în lista predefinită — utilizatorul l-a eliminat explicit. Nu elimina eventuale date istorice.

Dacă utilizatorul alege „Alt senzor”, poate scrie numele; aplicația îl memorează pentru utilizările viitoare. Păstrează codul OEM/producător, QR, poze/asociere poze, preț, cantitate și compatibilități. Tipuri diferite = exemplare separate, cu „+ Adaugă alt senzor”; cantitate doar pentru senzori identici. Nu confunda doi senzori diferiți pentru că au aceeași subcategorie. Denumirea exactă a senzorului trebuie să apară în stoc, căutare, detalii, WhatsApp și în listarea motorului (ex. „Senzor poziție ax cu came – VW Passat B6”). Stocul vechi generic rămâne vizibil/editabil, fără clasificare inventată.

Aplică în Motor complet și formularul individual, păstrând ID-ul `senzori_motor`. Schema actuală este minimală (`noStatus: true`); folosește selectorul reutilizabil și catalogul de valori memorate deja existent. Persistă tipul efectiv ca dată structurată, nu numai ca text în titlu.

### 8.2. AddPartScreen după „Salvează datele și continuă”

În pagina de finalizare Motor complet apare cardul cu Motorizare și KM. Elimină rubrica redundantă „Motorizare” de aici; rămâne numai KM. Aplică și la celelalte formulare Motor și anexe unde se repetă motorizarea din identificarea specifică.

Nu șterge informația de motorizare deja salvată și nu elimina câmpurile de identificare cilindree/combustibil/putere/cod motor. KM rămâne editabil, se persistă și se moștenește automat de către anexe, inclusiv dacă este introdus abia în pagina de finalizare.

Zone: `AddPartScreen.js`, configurarea câmpurilor, integrarea `domain/engineAnnexes.js`. Nu modifica inutil formularele altor categorii.

## 9. Două prețuri pentru Motor complet + total automat anexe

În pagina de finalizare AddPartScreen a Motor complet, în loc de un singur preț generic ambiguu, creează cardul compact de prețuri specific ansamblului motor. Păstrează cantitatea normală a motorului conform regulilor existente.

Exemplu aprobat (valori demonstrative, nu prețuri implicite):
```
Total prețuri anexe disponibile:    1.800 lei

[ Motor gol : 1.500 lei ]  [ Motor complet : 3.000 lei ]

Valoare vândute separat:            3.300 lei
Diferență preț pachet:                 300 lei
```

### 9.1. Calcul și persistență
- Două valori independente editabile: preț motor gol și preț motor complet cu toate anexele. Folosește Lei/€, conform aplicației. Nu suprascrie prețul introdus la modificarea unei anexe. Nu transforma prețul estimat în preț impus.
- Totalul anexelor disponibile se calculează automat din prețul individual × cantitatea disponibilă, fără piese vândute, retrase/detașate, sloturi implicite, dubluri sau copii de proiecție. La ansambluri imbricate, nu însuma prețul părintelui și al dotărilor deja incluse în acel preț. Prețurile anexelor individuale rămân neschimbate.
- Motorul gol include componentele de bază deja prezente conform selecției, inclusiv capac culbutori/baie când fac parte din motorul gol. Nu aduna prețul lor încă o dată la valoarea motorului gol.
- Valoare vândute separat = preț motor gol + totalul anexelor care nu sunt deja incluse în motorul gol.
- Diferență pachet = valoare vândute separat − preț motor complet. Poate fi pozitivă, negativă sau zero; afișează corect și cazul când prețul pachetului este mai mare.
- Dacă există anexe fără preț, semnalizează că totalul reflectă doar prețurile completate; nu prezenta diferența comparativă ca fiind certă. În monede amestecate afișează totalul separat pe monedă și calculează comparația numai când valorile sunt comparabile (fără conversie inventată). Acestea sunt măsuri de corectitudine financiară, fără a introduce un curs valutar nou.
- Păstrează prețurile în datele efective, backup, editare și în detaliile din stoc. Pentru anunțurile R23 care aveau numai prețul motorului complet, păstrează acel preț ca preț complet/legacy; prețul gol rămâne necompletat până îl introduce utilizatorul, nu copia sau inventa valoarea. O piesă Motor gol independentă păstrează fluxul de preț aprobat.
- La vânzarea/retragerea anexei se recalculează totalul disponibil. Prețurile cerute manual nu se modifică automat; dacă ansamblul a devenit incomplet, folosește semnalul de revizuire preț existent, astfel încât prețul complet vechi să nu fie prezentat drept ofertă pentru un motor încă complet.

### 9.2. Vânzare
La deschiderea dialogului de vânzare, precompletează prețul după tipul real de vânzare:

| Selecție | Valoare exemplu precompletată |
|---|---:|
| Motor gol | 1.500 lei |
| Motor complet, cu toate anexele disponibile | 3.000 lei |
| Motor gol + un injector de 250 lei | 1.750 lei |
| Doar injectorul | 250 lei |

Utilizatorul poate modifica prețul final înainte de confirmare. Dacă lipsește o valoare sau se combină monede incompatibile, nu inventa o ofertă; prețul final se completează/confirmă explicit. Nu permite vânzarea motorului complet dacă blocul ori chiulasa nu mai sunt disponibile. Păstrează vânzarea de bloc/chiulasă/capac/baie și fluxul „De postat” conform R22–R23. Vânzarea parțială nu trebuie să consume o cantitate mai mare decât cea selectată. Istoricul păstrează suma efectiv încasată la acel moment, distinctă de prețurile actuale ale stocului. Returul actualizează disponibilitatea fără să dubleze anexele.

În stoc/detalii afișează ambele prețuri (când sunt completate) și totalul anexelor. În partajare WhatsApp folosește prețul potrivit selecției, conform R23: la motor întreg un singur preț de pachet, fără lista prețurilor individuale; la anexa individuală prețul ei. Nu divulga automat ambele prețuri într-un mesaj de ofertă pentru o singură selecție.

Zone: `AddPartScreen.js`, `components/AssemblyCommercialFields.js`, `domain/priceTotals.js`, `domain/ensemble.js`, `domain/engineSales.js`, `components/SaleModal.js`, `PartDetailsScreen.js`, `domain/listing.js`, backup/stoc/filtre. Preferă funcție de calcul comună folosită de formular, detalii și vânzare, nu formule duplicate.

## 10. Criterii de acceptare (de rulat când utilizatorul cere implementarea)

- Selector an: un singur an fabricație; două extremități pentru compatibilitate, inclusiv 2005–2010; verifică an unic, anul final invalid, anul necompletat, perechi marcă/model independente și liste istorice discontinui. Căutare/WhatsApp corecte.
- Motor complet: exact 9 pictograme, nume vizibile, fără bifele capac/baie în identificare. Motor gol: numai cele două pictograme. Configurare capac Motor V și baie din două bucăți, senzor nivel ulei, bușon, fotografii, QR, preț; editare și confirmări fără dubluri implicite, păstrare a compatibilităților și locației.
- Chevron dreapta/în jos după starea reală la injector și celelalte controale extensibile; nu schimbă culoarea/starea de confirmare.
- Injector: cantitate și preț pe același rând, inclusiv când se introduce QR; exemplare identice și individuale validate fără QR duplicat. Alternator și pompă tandem: fără rubrica cantitate și fără „1 buc.”. Stoc istoric cu cantitate > 1 intact.
- Compatibilități proprii: mesaj verde, numai cele patru rubrici pe două rânduri, fără repetiția identificării și fără ani globali suplimentari ai codului motor. Datele preluate continuă să existe; se adaugă cod/pereche independent; memoria codurilor motor funcționează cu confirmare.
- EGR separat, răcitor separat, ansamblu, ambele piese independente pe același motor; QR/poze/prețuri distincte, vânzare/retur fără dubluri, migrare istorică.
- Eliminare checkbox redundant Alternator/Galerie etc. fără eliminarea dotărilor reale și fără pierderea datelor istorice ale opțiunii.
- Senzori: lista fără presiune carter, adăugare a două tipuri, cantitate identice, tip nou memorat, denumirea exactă la căutare și WhatsApp. Păstrează senzorii deja salvați.
- AddPartScreen: numai KM în cardul anterior Motorizare + KM; km introdus la final moștenit de anexe.
- Prețuri: exemplul 1500/1800/3000 produce 3300 valoare separat, 300 diferență, vânzare gol + injector 250 = 1750. Testează și cantitate > 1, anexe fără preț, monede diferite, vânzare/retragere/retur, preț final editat, includerea capacului/baiei o singură dată. Migrare a motorului R23 cu preț unic, fără a inventa preț gol.
- Teste complete pe stoc gol și date R23, fără regresii în R23, fără pierderi de date, fără modificare ID, QR, pictograme, fotografii. Actualizează testele vechi numai unde decizia R24 schimbă explicit așteptările. Testează pe ecrane înguste.

**Stadiu: doar plan documentat. Nu trimite încă prompt către Codex, nu implementa, nu porni build. Continuăm discuția cu Bloc motor și anexe.**
