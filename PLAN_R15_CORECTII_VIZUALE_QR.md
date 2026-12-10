# R15 — Corecții vizuale și sistem QR KOW
Documentație pentru implementare ulterioară, numai la solicitarea utilizatorului. Nu modifica codul sau main și nu porni build-ul acum. Păstrează funcționalitățile și designul aprobate R13/R14.

## 1. Locația piesei în detaliile din stoc
Titlul Locația piesei în stânga, tipul locației (Afară, Depozit etc.) cu pictogramă în dreapta pe același rând. Pentru locații cu rafturi, dedesubt trei căsuțe egale Raft, Coloană, Nivel, denumiri gri în interior, valori mari negre. Elimină șirul repetitiv cu locația completă. Card compact. Pentru alte tipuri afișează detaliile relevante; pentru ansambluri cu locații diferite păstrează Locații multiple. Aplică tuturor pieselor și componentelor din stoc, fără schimbarea datelor.

## 2. Proveniență
Titlul Proveniență în stânga, tipul Lot sau Mașină cu pictogramă în dreapta. Dedesubt denumirea completă aliniată la stânga, pe toată lățimea, text normal fără bold. Titlul și tipul rămân bold. Exemplu Lot Anglia 2026 noiembrie. Păstrează proveniența reală și eventualele acțiuni existente. Aplică pieselor și ansamblurilor.

## 3. Față completă — eliminare cod producător
În identificarea generală elimină Cod producător și butonul + aferent. Cod OEM general rămâne eliminat. Verifică adăugare și editare, inclusiv formulare generale care ar dubla rubricile. Codurile OEM și producător ale componentelor individuale rămân intacte. Nu șterge date istorice implicit.

## 4. QR ansamblu compact
Titlu Cod QR ansamblu și stare Confirmat în dreapta când valid. Pe un singur rând: câmp QR, pictogramă scanare cameră, pictogramă citire galerie, pictogramă bifă confirmare. Elimină butoanele mari textuale și mesajul redundant de confirmare. Păstrează validarea, erorile, unicitatea și funcțiile existente. Sincronizează cu formatul de la punctul 6.

## 5. Locația ansamblului
Reutilizează exact componenta vizuală deja aprobată și existentă pentru locația pieselor individuale: cinci pictograme egale pe un singur rând, în ordinea Depozit, Afară, Pe mașină, Altă zonă, Curte, fără text și săgeți. Aceleași pictograme, dimensiuni, culori și stare selectată. Păstrează câmpurile condiționale și accesibilitatea. Nu redesena locațiile individuale, utilizatorul le-a confirmat corecte.

## 6. Format universal QR
Codurile noi au format KOW-1 până la KOW-99999999. Prefix fix KOW- vizibil în interiorul rubricii, imposibil de șters; utilizatorul introduce exclusiv cifre, tastatură numerică la focus. Sufix de 1–8 cifre, valoare între 1 și 99999999. Propunere tehnică pentru unicitate: normalizează zerourile inițiale la forma canonică (KOW-001 = KOW-1), respinge zero și valori invalide, fără trunchiere silențioasă. Câmp gol rămâne necompletat, nu salva prefixul singur. La scanare/citire galerie a unui cod valid, completează sufixul fără prefix duplicat; validează înainte de salvare. Unicitate în întregul inventar conform regulilor existente, inclusiv ansambluri și componente, fără a bloca editarea propriului cod. Codurile istorice rămân funcționale, căutabile și scanabile exact cum sunt; nu le converti sau suprascrie automat. La editarea unei piese vechi păstrează codul vechi până la înlocuire explicită. Componentă universală reutilizată în toate rubricile dedicate QR: piese, ansambluri, componente, accesorii unde există QR, retururi, De postat și căutare dedicată QR. Nu limita bara generală de căutare la cifre. Nu schimba regulile existente privind QR opțional sau obligatoriu. Nu atribui automat numere noi fără acțiunea utilizatorului.

## Verificări ulterioare
Testează cardurile pe ecrane mobile înguste, adăugare/editare, locații individuale neschimbate, coduri componente intacte, QR manual/cameră/galerie, limite 1 și 99999999, cod gol, zero, duplicate, coduri vechi, retururi și căutare. Păstrează datele și funcțiile existente. Acest commit conține exclusiv documentația R15.

## 7. Pictograme locație — varianta 1 aprobată
Actualizează punctul 5: păstrează layoutul compact existent, dar înlocuiește pictogramele în toate selectoarele de locație, inclusiv componente individuale și ansambluri, cu echivalentele vizuale minimaliste: Depozit = warehouse, Afară = sun, Pe mașină = car-front, Altă zonă = map-pin, Curte = fence. Folosește biblioteca existentă sau echivalente grafice fidele dacă numele nu sunt disponibile. Cinci butoane egale pe un singur rând, fără text vizibil, etichete de accesibilitate, verde pentru selecție. Nu schimba datele sau comportamentul locațiilor. Această alegere înlocuiește cerința de păstrare a pictogramelor vechi din punctul 5, nu layoutul aprobat.

## 8. Trim → Alte elemente caroserie
Redenumește subcategoria fără pierdere de date sau schimbare inutilă a identificatorului intern. Tipuri predefinite exclusiv: Bare longitudinale plafon (nări), Bare transversale plafon, Capac rezervor combustibil, Capac port încărcare electrică, Cârlig remorcare, Plafon cabrio complet, Hardtop cabrio. Buton + pentru tipuri noi memorate permanent. Câmpuri generale, poziție unde relevantă, fără formulare speciale per tip. Chederele vor aparține categoriei Interior, actuatoarele categoriei Electrice, grila sub parbriz categoriei Grile; nu implementa categorii noi sau mutări automate necerute acum. Restul propunerilor excluse.

## 9. Portbagaj / Hayon — șase module independente
La intrarea în subcategorie afișează șase carduri egale în grid cu pictograme, apoi deschide formularul specific. La editare intră direct în tipul salvat. Module separate propuse: PortbagajSedanForm.js, HayonLunetaFixaForm.js, HayonLunetaIndependentaForm.js, HayonDivizatForm.js, HayonFaraLunetaForm.js, UsiSpateLateraleForm.js. Reutilizează componentele comune și registrul existent, fără duplicarea logicii. Tip constructiv persistat, navigare înapoi și draft păstrate. Datele vechi fără tip nu se clasifică arbitrar; păstrează accesul și cere alegerea tipului când este necesar, fără pierdere de date.
### Design aprobat
Folosește exclusiv cele șase pictograme finale aprobate din `KOW_pictograme_hayon.zip`. PNG 512x512, fundal alb, fără texte/chenare, stil line art / sketch, vedere din spate, gri/alb/negru cu stopuri roșii, proporții corectate vertical. Nu regenera, nu deforma, nu înlocui cu fotografii sau 3D. Asset-uri locale offline, fit contain. Cele șase pictograme originale sunt disponibile în repository, în folderul `assets/hayon/`.

- `assets/hayon/portbagaj_sedan.png`
- `assets/hayon/hayon_luneta_fixa.png`
- `assets/hayon/hayon_luneta_independenta.png`
- `assets/hayon/hayon_divizat.png`
- `assets/hayon/hayon_fara_luneta.png`
- `assets/hayon/usi_spate_laterale.png`

Carduri conforme designului actual al aplicației, nu copia headerul sau barele roșii din machetă.
### Reguli comune
Identificare standard marcă, model, an, culoare, cod culoare, cod OEM și producător, compatibilități, fotografii, preț, QR, locație, proveniență. Caracteristici simple bife, Facelift și Non-Facelift independente. Accesorii cu coduri/fotografii/exemplare, suplimentare memorate conform sistemului existent, vânzare separată. Stare Complet/Incomplet/Gol conform regulilor existente. Nu dubla caracteristicile cu inventar fizic. Păstrează datele istorice ale accesoriilor eliminate. Tipurile 3, 4, 6 reutilizează sistemul universal de ansambluri: componente independente, adăugare nouă/din stoc/QR, preț/QR/locație/stare proprii, vânzare integrală/parțială, retur, fără dublare stoc sau venit. Tipurile 1, 2, 5 au o singură componentă principală.
### Tip 1 — Portbagaj Sedan
Caracteristici (6): Facelift; Non-Facelift; Deschidere electrică; Soft Close; Cameră marșarier; Eleron integrat.
Accesorii (13): Broască portbagaj; Buton deschidere portbagaj; Modul iluminare număr; Cameră marșarier; Motor Soft Close; Amortizoare portbagaj; Balamale portbagaj; Instalație electrică; Capitonaj interior portbagaj; Ornament exterior portbagaj; Eleron; Stopuri montate pe portbagaj; Butuc cheie.
### Tip 2 — Hayon cu lunetă fixă
Caracteristici (9): cele 6 de la tipul 1 plus Lunetă încălzită; Lunetă fumurie; Ștergător lunetă.
Accesorii (19): Broască portbagaj; Buton deschidere portbagaj; Modul iluminare număr; Cameră marșarier; Motor Soft Close; Amortizoare hayon; Amortizoare electrice hayon; Balamale hayon; Instalație electrică; Capitonaj interior hayon; Ornament exterior hayon; Eleron; Stopuri montate pe hayon; Butuc cheie; Lunetă; Motor ștergător lunetă; Braț ștergător lunetă; Lampă frână centrală; Modul antenă lunetă. Luneta vandabilă separat.
### Tip 3 — Hayon cu lunetă independentă
Caracteristici (9): identice tipului 2.
Componente principale: hayon și lunetă independentă; luneta nu apare duplicat ca accesoriu.
Accesorii hayon (14): Broască portbagaj; Buton deschidere portbagaj; Modul iluminare număr; Cameră marșarier; Motor Soft Close; Amortizoare hayon; Amortizoare electrice hayon; Balamale hayon; Instalație electrică hayon; Capitonaj interior hayon; Ornament exterior hayon; Eleron; Stopuri montate pe hayon; Butuc cheie.
Accesorii lunetă (9): Broască lunetă; Buton deschidere lunetă; Balamale lunetă; Amortizoare lunetă; Motor ștergător lunetă; Braț ștergător lunetă; Lampă frână centrală; Modul antenă lunetă; Instalație electrică lunetă. Vânzare lunetă completă/goală sau accesorii; actualizare ansamblu fără vânzări duble.
### Tip 4 — Hayon divizat orizontal
Caracteristici (10): Facelift; Non-Facelift; Deschidere electrică hayon superior; Deschidere electrică hayon inferior; Soft Close; Cameră marșarier; Eleron integrat; Lunetă încălzită; Lunetă fumurie; Ștergător lunetă.
Componente principale superior/inferior, reprezentare vizuală distinctă, selectabile independent.
Superior (18): Broască hayon superior; Buton deschidere hayon; Cameră marșarier; Motor Soft Close; Amortizoare hayon; Amortizoare electrice hayon; Balamale hayon superior; Instalație electrică; Capitonaj interior; Ornament exterior; Eleron; Stopuri montate pe hayon; Butuc cheie; Lunetă; Motor ștergător lunetă; Braț ștergător lunetă; Lampă frână centrală; Modul antenă lunetă.
Inferior (10): Broască hayon inferior; Buton deschidere hayon inferior; Motor Soft Close inferior; Amortizoare hayon inferior; Balamale hayon inferior; Cabluri / limitatoare deschidere; Instalație electrică hayon inferior; Capitonaj interior hayon inferior; Ornament exterior hayon inferior; Stopuri montate pe hayon inferior.
### Tip 5 — Hayon fără lunetă
Caracteristici (6): identice tipului 1.
Accesorii (16): Broască hayon; Buton deschidere hayon; Modul iluminare număr; Cameră marșarier; Motor Soft Close; Amortizoare hayon; Amortizoare electrice hayon; Balamale hayon; Instalație electrică; Capitonaj interior hayon; Ornament exterior hayon; Eleron; Stopuri montate pe hayon; Butuc cheie; Lampă frână centrală; Mâner interior hayon.
### Tip 6 — Uși spate laterale
Componente stânga/dreapta independente, set complet selectează ambele, cu/fără geamuri. Caracteristici (8): Facelift; Non-Facelift; Geam încălzit; Geam fumuriu; Ștergător geam; Cameră marșarier; Deschidere la 180°; Deschidere la 270°.
Accesorii (17) per ușă: Broască ușă; Mâner exterior; Mâner interior; Butuc cheie; Balamale ușă; Limitator deschidere ușă; Instalație electrică; Capitonaj interior ușă; Ornament exterior ușă; Modul iluminare număr; Cameră marșarier; Geam ușă; Motor ștergător geam; Braț ștergător geam; Lampă frână centrală; Stopuri montate pe ușă; Modul antenă geam.
Fără geamuri ascunde caracteristicile și accesoriile specifice geamului. Copiere opțională a caracteristicilor comune între uși conform R14, fără duplicare identități/coduri/QR/fotografii.
### Verificări
Testează toate cele șase rute, editare, draft, tip salvat, listele exacte și condițiile geamurilor, vânzări și retururi pe componente/accesorii, stoc/căutare, compatibilitate cu datele vechi. Nu modifica alte subcategorii. Doar documentație în acest commit, fără implementare sau build.
