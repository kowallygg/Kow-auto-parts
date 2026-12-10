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
