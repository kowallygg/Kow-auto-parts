# R7 — Subcategorii Caroserie și exterior
STATUS FINAL: GATA — întregul lot R7 aprobat pentru implementare și testare. Această aprobare înlocuiește toate instrucțiunile temporare de așteptare GATA din secțiunile de mai jos. Lucrează exclusiv pe codex/plan-modificari; păstrează R6 și Bara față funcționale. Nu modifica main. Build APK după implementare și verificări.

## Bară spate
Modul separat propus: forms/caroserie/BaraSpateForm.js. Reutilizează componentele comune și structura generală Bara față, fără modificarea formularului Bara față sau a designului aprobat R6. Păstrează câmpurile generale, tip bară dependent de marcă/model, stare completă/incompletă/goală, compatibilități, proveniență, lot, coduri, fotografii, preț, cantitate, locație, QR.

### Dotări aprobate (numerotare originală)
- Electronică: 1 Senzori parcare PDC; 2 Senzori Park Assist; 3 Radar lateral stânga; 4 Radar lateral dreapta; 5 Radar trafic transversal spate; 6 Senzori avertizare coliziune spate; 8 Cameră 360° spate; 9 Senzor deschidere portbagaj cu piciorul; 10 Antenă Keyless; 11 Instalație electrică; 12 Modul electronic.
- Iluminare: 14 Catadioptru stânga; 15 Catadioptru dreapta; 21 Iluminare număr înmatriculare.
- Difuzoare și evacuare: 23 Difuzor bară spate; 24 Spoiler inferior; 28–30 Ornament evacuare (o singură dotare, multiple exemplare, poziții opționale).
- Remorcare: 32 Capac cârlig remorcare; câmp Da/Nu pentru mașină echipată cu cârlig de remorcă (nu este accesoriu de vândut).
- Estetică: 38 Bandou bară spate; 39 Ornament cromat.
- Suporturi și protecții: 44 Absorbant impact (polistiren); 45 Armătură bară spate; 46 Suport lateral stânga; 47 Suport lateral dreapta; 48 Suport central; 49 Scut inferior bară spate; 50 Ghidaje laterale.
- Dotări suplimentare memorate automat, specifice subcategoriei.

Eliminate explicit: 7,13,16,17,18,19,20,22,25,26,27,31,33,34,35,36,37,40,41,42,43. Nu introduce rubricile Configurație evacuare sau Decupaj pentru cârlig.

### Comportament
Checkboxuri, coduri multiple cu plus discret, exemplare și poziții, fotografii cameră/galerie/asociere/eliminare, PDC cu grupuri și poziții conform sistemului existent. Păstrează memorarea, căutarea după cod, WhatsApp, vânzarea completă/goală/selectivă, generarea ciornelor pentru accesorii rămase, retururi și istoricul. Integrare minimă în navigare și registrul formularelor; fără refactorizări necerute. Testează regresiile la aprobarea finală.

## Aripă față — aprobată
Modul separat: forms/caroserie/AripaFataForm.js. Reutilizează rubricile și componentele generale existente, designul aprobat R6, fără modificarea formularelor altor subcategorii.
### Rubrici specifice
- Poziție: reutilizează exclusiv rubrica din formularul principal; nu adăuga rubrică duplicată.
- Material: listă predefinită, doar selectare: Plastic / Metal / Aluminiu.
- Tip aripă: Standard / Sport / Lățită; valori noi memorate automat.
- Denumirile rubricilor în interiorul câmpurilor, conform stilului aprobat.
Nu introduce rubricile Orificiu semnalizare și Orificiu grilă ventilație.
### Dotări standard (10)
- Electronică și iluminare: Semnalizator lateral; Cameră laterală; Side Marker.
- Estetică și ventilație: Grilă / ornament ventilație (o singură dotare); Emblemă; Bandou aripă; Ornament cromat; Conductă de aer.
- Suporturi: Suport (o singură dotare, multiple exemplare și poziții opționale); Suport prindere bară.
- Dotări suplimentare cu memorare automată specifică subcategoriei.
Nu include implicit Senzor Park Assist, Instalație electrică, Extensie aripă, Suport prindere far, Carenaj roată, Izolație fonică aripă, Protecție interioară aripă, Apărătoare noroi. Suport superior/inferior sunt reunite în Suport. Grilă ventilație și Ornament grilă ventilație sunt reunite.
Nu introduce lista de defecte predefinite; păstrează descrierea defectelor existentă.
### Comportament
Reutilizează codurile multiple, checkboxurile compacte, exemplarele, fotografiile individuale, memorarea, compatibilitățile, căutarea, WhatsApp, vânzarea selectivă și ciornele, stocul, retururile și istoricul existente. Integrare minimă; fără refactorizări necerute.
Aprobarea acestei subcategorii autorizează doar documentarea, nu implementarea sau build-ul. Așteaptă GATA pentru întregul lot.

## Aripă spate — aprobată
Folosește exclusiv formularul general Adaugă piesă existent. Fără modul special, rubrici sau dotări suplimentare. Poziția rămâne exclusiv în formularul principal.

## Capotă față — aprobată
Modul separat forms/caroserie/CapotaFataForm.js. Rubrici generale existente, Material (Metal, Aluminiu, Plastic, Carbon), două butoane independente Facelift și Non-facelift, ambele selectabile simultan sau niciunul dacă necunoscut. Salvează și permite căutarea după aceste informații. Fără Tip capotă.
Dotări:
- Balama stânga, Balama dreapta, imediat după acestea bifă Balamale active (protecție pietoni), doar atribut boolean fără coduri, fotografii, exemplare sau vânzare separată.
- Amortizor capotă, Cârlig închidere.
- Duze spălare parbriz, cu bife interne Duze încălzite și Furtunuri spălare (nu accesorii separate).
- Izolație fonică capotă, Emblemă, Grilă radiator.
- Dotări suplimentare memorate automat.
Eliminate din lista propusă: 4,5,7,12,16,17,18,19,20; 8 transformat în atribut Balamale active; 11 integrat în 9 ca bifă. Reutilizează componentele comune, coduri multiple, fotografii, exemplare, vânzare completă/goală/selectivă și ciorne, fără modificarea altor formulare. Așteaptă aprobarea finală a întregului lot înainte de implementare/build.

## Portbagaj / Hayon — aprobat
Modul separat forms/caroserie/PortbagajHayonForm.js. Rubricile generale existente, Material și butoane independente Facelift / Non-facelift (ambele selectabile), ca la Capotă față.
### Caracteristici (atribute, nu accesorii de vândut)
Deschidere electrică; Soft Close; Lunetă cu deschidere separată; Hayon din două bucăți.
La bifarea Lunetă cu deschidere separată apar exclusiv în secțiunea condițională: Broască închidere lunetă, Balamale lunetă, Amortizoare lunetă, Mâner deschidere lunetă, Buton deschidere lunetă. Coduri, exemplare și fotografii proprii, distincte de cele ale hayonului principal. Nu pierde datele introduse accidental la schimbarea bifei; nu include accesorii inactive în vânzare.
### Dotări aprobate (numerotare originală)
- Prindere și deschidere: 1 Balama stânga; 2 Balama dreapta; 3 Amortizor hayon; 4 Amortizor electric hayon; 5 Motor deschidere hayon; 6 Broască închidere; 7 Sistem Soft Close (accesoriu fizic distinct de atribut); 8 Mâner deschidere exterior; 9 Buton deschidere exterior; 10 Buton închidere interior.
- Lunetă și ștergere: 12 Lunetă; 13 Motor ștergător lunetă; 14 Braț ștergător; 15 Duză spălare lunetă. 17,18,19 mutate în secțiunea condițională de mai sus, împreună cu variantele 8 și 9 specifice lunetei.
- Iluminare și electronică: 20 Stop stânga; 21 Stop dreapta; 22 Stop central frână; 23 Iluminare număr înmatriculare; 24 Cameră marșarier; 25 Cameră 360°; 26 Antenă Keyless; 27 Instalație electrică; 28 Amplificator antenă; 29 Antenă radio.
- Estetică: 30 Eleron; 32 Emblemă; 34 Ornament cromat; 36 Ornament număr înmatriculare; 38 Ornament interior hayon.
- Modul iluminare număr / deschidere hayon: ansamblu unic cu bife interne Iluminare număr, Buton deschidere, Cameră marșarier, Mâner deschidere. Coduri și fotografii ale ansamblului; bifele interne nu creează automat accesorii independente. Păstrează opțiunile individuale pentru piese separate fizic, fără dublă contabilizare a aceluiași exemplar.
- Dotări suplimentare memorate automat, specifice subcategoriei.
Eliminate explicit: 11,16,31,33,35,37,39,40,41,42,43.
### Comportament
Reutilizează componentele comune aprobate R6, checkboxuri compacte, coduri multiple, poziții/exemplare, fotografii, memorare, compatibilități, căutare, WhatsApp, vânzare completă/goală/selectivă, ciorne, retururi și istoric. Integrare minimă, fără schimbări la alte formulare. Aprobarea autorizează doar documentarea; așteaptă GATA pentru întregul lot înainte de implementare/build.

## Ușă — aprobată
Modul separat forms/caroserie/UsaForm.js. Reutilizează formularul general și designul R6. Poziția exclusiv din formularul principal, fără duplicare.
### Rubrici specifice
Material: Metal / Aluminiu / Plastic / Carbon. Butoane independente Facelift / Non-facelift, ambele selectabile. Bife Geam fără ramă, Ușă culisantă, Deschidere electrică. Caracteristicile geamului se află la dotarea geamului, nu duplicat la nivelul ușii.
### Dotări aprobate (numerotare originală)
- Prindere și închidere: 1 Balama superioară; 2 Balama inferioară; 3 Limitator ușă; 4 Broască ușă (bifă internă Soft Close, punctul 5 integrat); 6 Mâner exterior (bife interne Keyless, Iluminare, Orificiu pentru butuc, Butuc cheie inclus, Cablu deschidere inclus); 11 Senzor Keyless; 12 Antenă Keyless.
- Geamuri: 14 Geam mobil; 15 Geam fix (fiecare cu bife Dublu, Acustic, Fumuriu, Atermic); 16 Macara geam; 17 Motor macara geam; 18 Cheder geam; 21 Ornament exterior geam; 22 Ornament interior geam.
- Electronică: 25 Modul electronic ușă; 26 Instalație electrică; 34 Senzor impact lateral; 35 Airbag lateral.
- Audio: 37 Difuzor bass; 38 Difuzor medii; 39 Tweeter.
- 42 Oglindă exterioară completă, cu bife interne Reglaj electric, Rabatabilă electric, Încălzire, Memorie, Heliomată (antiorbire automată), Senzor unghi mort, Cameră 360°, Semnalizator integrat, Iluminare sol, Coborâre automată la marșarier, Reglaj manual.
- 52 Față de ușă (dotare simplă, fără formular intern; subcategoria proprie va fi definită separat); 57 Bandou exterior; 58 Ornament cromat.
- Dotări suplimentare memorate automat, specifice subcategoriei.
Eliminate ca dotări independente: 5,7,8,9,10,13,19,20,23,24,27,28,29,30,31,32,33,36,40,41,43,44,45,46,47,48,49,50,51,53,54,55,56,59,60,61,62,63. Punctele 5,8,9 integrate în dotările indicate mai sus. Nu adăuga bife generale Soft Close, Keyless, iluminare ambientală sau perdeluțe. Dotările eliminate pot fi tratate ulterior în subcategorii proprii.
### Comportament
Opțiunile interne sunt atribute ale accesoriului, nu piese independente; apar la selectarea dotării, se păstrează la salvare, vânzare și transfer în De postat. Reutilizează coduri multiple, fotografii, exemplare, căutare, WhatsApp, vânzare completă/goală/selectivă, ciorne, retururi și istoric. Fără refactorizări sau modificări la alte formulare, cu excepția corecției de poziție la aripi documentate mai sus. Așteaptă GATA pentru întregul lot înainte de implementare/build.

## Prag și Grilă — aprobate
Ambele subcategorii folosesc exclusiv formularul general Adaugă piesă existent, identic ca abordare cu Aripă spate. Doar selectarea subcategoriei și completarea rubricilor generale. Fără module speciale, rubrici suplimentare sau dotări predefinite. Nu modifica formularul general. Așteaptă GATA pentru întregul lot înainte de implementare/build.

## Carenaj roată — aprobat
Modul separat forms/caroserie/CarenajRoataForm.js. Formular general existent, fără rubrică Material sau poziție duplicată. Butoane independente Facelift / Non-facelift, ambele selectabile. Înlocuiește lista Secțiune carenaj cu bife independente Spre față și Spre spate; fiecare bifă deschide coduri individuale multiple cu plus, fotografii și posibilitatea vânzării separate. Pentru carenaj dintr-o singură bucată se folosesc codurile generale. Dotări standard: Conductă răcire frâne și Capac acces becuri far. Dotări suplimentare memorate automat. Eliminate punctele 2,4,5,6,7,8 din propunere. Reutilizează comportamentul comun pentru stoc, vânzare selectivă și ciorne.

## Scuturi — aprobate
Modul separat forms/caroserie/ScuturiForm.js. Formular general existent, fără Material, fără poziție duplicată, fără secțiune de dotări sau accesorii. Butoane independente Facelift / Non-facelift, ambele selectabile.
Tip scut: Scut motor, Scut cutie viteze, Scut podea, Scut bară față, Scut bară spate. Permite adăugarea tipurilor noi cu memorare automată. Nu include implicit Scut radiator, rezervor, diferențial, termic evacuare, termic motor, baterie, punte față sau punte spate.
Pentru Scut bară față, buton plus pentru adăugarea mai multor secțiuni: Central, Colțar stânga, Colțar dreapta. Fiecare secțiune are coduri proprii, fotografii și posibilitatea vânzării separate, folosind mecanismele existente.
Pentru ambele subcategorii păstrează designul R6 și funcționalitățile comune. Fără modificări de cod sau build înainte de GATA pentru întregul lot.

## Geamuri — aprobate
Modul separat forms/caroserie/GeamuriForm.js. Tipuri: Parbriz, Lunetă, Geam mobil ușă, Geam fix ușă, Geam lateral caroserie; tipuri noi memorate automat. Caracteristici generale cu bifă: Geam dublu, Geam fumuriu, Geam încălzit.
Pentru Parbriz apar suplimentar bifele Senzor ploaie, Senzor lumină, Senzor umiditate, Suport cameră frontală, Head-Up Display (HUD), Încălzire zonă ștergătoare, Bandă parasolar, Antenă integrată, Suport oglindă retrovizoare.
Pentru Lunetă apare suplimentar doar Antenă integrată. Fără caracteristici specifice suplimentare pentru geamuri laterale. Bifele sunt atribute, fără coduri individuale. Fără Facelift / Non-facelift. Păstrează dotările suplimentare memorate automat și rubricile generale existente, fără duplicarea poziției. Geamurile de trapă și panoramic sunt tratate în subcategoria separată.

## Trapă / Plafon panoramic — aprobată
Subcategorie nouă în Caroserie și exterior, pictogramă proprie conform grilei R6, modul separat forms/caroserie/TrapaPanoramicForm.js.
Tipuri: Trapă electrică, Plafon panoramic fix, Plafon panoramic cu deschidere. Fără trapă manuală.
Dotări standard exclusiv: Motor deschidere geam, Parasolar manual, Parasolar electric, Modul electronic. Dotări suplimentare memorate automat. Coduri multiple, fotografii, exemplare și vânzare individuală conform mecanismelor comune.

## Oglinzi exterioare — aprobate
Modul separat forms/caroserie/OglinziForm.js. Exclusiv bife de caracteristici: Reglaj electric, Rabatabilă electric, Încălzire, Memorie, Heliomată (antiorbire automată), Senzor unghi mort, Cameră 360°, Semnalizator integrat, Iluminare sol, Coborâre automată la marșarier. Butoane independente Facelift / Non-facelift, ambele selectabile.
Fără Reglaj manual, fără liste de componente mecanice, estetice sau electrice, fără formular specific sticlei, fără Dotări suplimentare. Caracteristicile nu sunt accesorii de vândut separat. Codurile, fotografiile, poziția, culoarea, prețul și restul rubricilor rămân în formularul principal.
Pentru toate cele trei subcategorii păstrează designul R6, componentele comune și funcționalitățile existente; fără refactorizări necerute. Documentarea este aprobată; implementarea și build-ul așteaptă confirmarea finală pentru întregul lot.

## Aprobarea finală R7
Implementează toate cele 13 subcategorii documentate, păstrând Bara față existentă. Verifică integrarea în adăugare, editare, detalii, stoc, căutare, WhatsApp, vânzări selective, ciorne, retururi și persistență. Nu introduce rubrici eliminate sau date fictive. Folosește componentele existente, fără refactorizări necerute. Rulează testele existente și adaugă teste pentru noile formulare și regresii. Raportează fișierele schimbate, rezultatele testelor și eventualele blocaje înainte de build.
