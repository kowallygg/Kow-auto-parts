# R19 — Corecții după testarea R16–R18
Plan aprobat pentru implementare ulterioară. Nu modifica codul, main sau build în această etapă.

## 1. Selector monedă
Butoanele € / Lei nu funcționează în subcategorii. Verifică toate formularele add/edit, handler-ele, propagarea stării și persistența. Moneda selectată neagră, cealaltă albă; păstrează valorile istorice fără conversie automată.

## 2. Selector stare
Completă / Goală / Incomplet nu funcționează în subcategorii. Remediază universal, add/edit, păstrând cele trei butoane egale și logica originală: Incomplet este checkbox, nu stare exclusivă. Verifică persistența și efectele asupra accesoriilor fără pierdere de date.

## 3. Căutare HomeScreen
Problema R17 persistă după testare. Identifică cauza reală a închiderii aplicației la afișarea rezultatelor; investighează loguri și compară StockScreen. Păstrează algoritmul, evidențierea, scroll, X, resetarea și navigarea. Nu strica StockScreen. Cauza nu este confirmată.

## 4. Ștergere în masă anunțuri
Setări → Administrare stoc. Opțiuni: toate anunțurile, categorie, subcategorie, selecție manuală multiplă. Date reale, previzualizare listă și număr, confirmare explicită, backup înainte de operație, tranzacție sigură cu rollback. Verifică relațiile ansamblu/componentă/accesoriu, nu șterge implicit piese din afara selecției; explică impactul și blochează operațiile ambigue. Eliberează QR numai dacă nu mai este utilizat și regulile istorice permit. Curăță doar fotografii fără referințe inclusiv în istoric, retururi, arhivă și drafturi. Păstrează mașini, loturi, categorii, date memorate, vânzări și cheltuieli; păstrează referințele istorice valide. Funcție permanentă.

## 5. Resetare istoric vânzări
Funcție separată în Administrare stoc, destinată inclusiv finalului testelor. Previzualizare impact, confirmare explicită, backup verificat și resetare atomică. Elimină istoricul vânzărilor, retururilor și tranzacțiilor aferente, recalculează încasări și grafice; nu reintroduce automat piese vândute în stoc. Păstrează mașini, loturi, cheltuieli, configurări și integritatea relațiilor. Resetare cheltuieli și resetare completă stoc/tranzacții au fost propuse suplimentar, dar nu sunt explicit aprobate separat; nu implementa fără confirmare.

## 6. Pictograme subcategorii
Capotă și Ușă: piesa complet vizibilă, inclusiv rama geamului ușii, centrată, fără tăiere sau deformare. Păstrează cardurile pătrate și stilul existent. Regulă universală de afișare contain, nu crop.
Portbagaj/Hayon: utilizatorul a aprobat pictogramele 3D din conversație, în stilul pictogramelor de subcategorii, gri metalizat, cu stopuri roșii unde există și fără fundal. Păstrăm cinci pictograme din varianta inițială și înlocuim exclusiv hayonul fără lunetă cu varianta corectată, de dubă, aprobată ulterior. Nu folosi imaginile alternative afișate în recapitulare. Referințe originale: `Car Tailgate Types Infographic.png` și `Rear Vehicle Panels Comparison Grid.png`. Păstrează designul aprobat:
- Portbagaj Sedan: capac portbagaj cu stopuri roșii.
- Hayon cu lunetă fixă: hayon închis, geam și ștergător.
- Hayon cu lunetă independentă: luneta ridicată separat.
- Hayon divizat orizontal: partea superioară ridicată, partea inferioară coborâtă.
- Hayon fără lunetă: hayon de dubă dintr-o singură bucată, panou metalic plin în loc de geam, NU ramă goală, NU două uși.
- Uși spate laterale: două uși verticale de dubă.
Export ulterior șase PNG individuale cu fundal transparent, fără text/carduri, proporții păstrate, înlocuire `assets/hayon/` cu aceleași nume existente: `portbagaj_sedan.png`, `hayon_luneta_fixa.png`, `hayon_luneta_independenta.png`, `hayon_divizat.png`, `hayon_fara_luneta.png`, `usi_spate_laterale.png`. Referința vizuală aprobată există în conversație; fișierele individuale nu au fost încă pregătite sau încărcate în GitHub. Nu regenera arbitrar designul aprobat.

## Verificare
Păstrează R1–R18, testează toate subcategoriile add/edit, căutarea, operațiile distructive cu date de test și rollback, relațiile și fotografiile. Raportează limitările și testele reale. Lucru exclusiv pe codex/plan-modificari. Acest document este doar planul.
