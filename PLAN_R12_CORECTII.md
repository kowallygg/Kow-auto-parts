# R12 — Corecții aprobate după build R11
Lucrează exclusiv pe codex/plan-modificari. Inspectează implementarea actuală și aplică punctual următoarele cerințe. Păstrează designul, datele, funcțiile și resursele grafice existente. R12 prevalează asupra cerințelor anterioare în caz de conflict.

## 1. Față completă — identificare
Elimină rubrica Cod OEM din identificarea generală a ansamblului. Păstrează codurile individuale ale componentelor.

## 2. Față completă — precompletare
La Adaugă piesă nouă dintr-o poziție a ansamblului, copiază exact valorile din formularul Față completă în câmpurile editabile corespunzătoare ale formularului componentei: Marcă, Model, An fabricație, Ani compatibili (toate valorile selectate), Cod culoare, Culoare. Aplică tuturor componentelor cu rubricile respective, inclusiv capotă, aripi și bară. Nu introduce câmpuri de culoare în formularele care nu le au. Nu afișa datele doar ca text informativ. Păstrează editările individuale și datele originale ale pieselor asociate din stoc.

## 3. Față completă — salvare și navigare
Bug: Salvează și continuă din formularul capotei duce în AddPartScreen ca piesă individuală. Corectează universal pentru toate componentele: salvează datele componentei în ansamblul în curs și revino direct în formularul Față completă, cu toate datele și componentele anterioare intacte. Actualizează poziția și reprezentarea vizuală. Nu crea anunț individual duplicat, nu pierde draftul, nu declanșa salvarea întregului ansamblu prematur. Fluxul normal de adăugare individuală rămâne neschimbat. Verifică și revenirea fără salvare.

## 4. Față completă — închiderea selectorului
Fereastra Scanează QR / Din stoc / Adaugă piesă nouă trebuie să aibă X dreapta sus și Anulează. Back Android închide întâi fereastra. Revenire la ansamblu fără pierderea datelor și fără obligația de a intra într-un formular. Testează selectarea unei alte poziții imediat după anulare.

## 5. Mâner exterior — poziții
Afișează permanent patru checkbox-uri independente, în două coloane: stânga sus Stânga față, stânga jos Stânga spate; dreapta sus Dreapta față, dreapta jos Dreapta spate. Permite orice combinație, inclusiv toate patru. Nu limita la două poziții.

## 6. Mâner exterior — compatibilitate poziții
În detaliile fiecărui mâner selectat, după coduri, rubrica Compatibil și cu, cu aceleași patru poziții în două coloane. Poziția proprie implicită, celelalte manual. Compatibilitatea reciprocă între pozițiile declarate, fără presupuneri automate despre alte poziții. Căutarea și filtrele găsesc piesa după poziția fizică și cele compatibile, fără duplicarea stocului sau rezultatelor. Vânzarea elimină exemplarul din toate rezultatele relevante.

## 7. Mâner exterior — copiere automată
Când utilizatorul selectează mai multe mânere fizice și completează unul, bifarea compatibilității cu o altă poziție fizică selectată precompletează automat formularul acelui mâner cu toate detaliile sursei: coduri OEM și producător, caracteristici, dotări, fotografii și celelalte date aplicabile. Exemplu Stânga față -> Stânga spate. Compatibilitate reciprocă. Datele copiate rămân editabile independent; nu sincroniza forțat editările ulterioare și nu suprascrie în tăcere datele deja completate manual (cere confirmare dacă există conflict). Nu copia identitatea internă, QR-ul, poziția fizică sau istoricul. Referințele foto pot fi comune, cu ștergere sigură. Dacă poziția compatibilă nu este selectată ca piesă fizică, nu crea o piesă nouă.

## 8. Mâner exterior — salvare multiplă
La salvarea formularului standalone, creează câte un anunț separat pentru fiecare poziție fizică selectată, cu identitate și QR proprii conform regulilor existente de atribuire QR, detalii și compatibilități individuale, vânzare independentă. Patru poziții fizice = patru anunțuri; o poziție fizică și trei compatibilități = un anunț. Nu crea suplimentar un anunț părinte/set duplicat. Salvează atomic sau gestionează sigur eșecul/reîncercarea fără duplicate. Nu inventa QR-uri care încalcă fluxul existent. Respectă cantitățile și evidența financiară fără multiplicarea nejustificată a costului de proveniență.

## 9. Ușă — compatibilități pentru Mâner exterior și Broască ușă
Reutilizează modulul de compatibilitate în detaliile fiecărui exemplar al acestor două dotări. Poziția originală preluată de la ușă când este determinată; celelalte poziții manual, două coloane. Păstrează codurile, fotografiile și toate caracteristicile existente, inclusiv Soft Close și dotările mânerului. Compatibilitățile sunt individuale, căutabile și persistente inclusiv când piesa este montată pe ușă. Transferă integral la vânzare selectivă, De postat, retur și stoc individual, după caz. Nu crea anunțuri suplimentare doar prin bifarea compatibilității în Ușă.

## Verificări obligatorii
Testează toate cele șase valori precompletate, salvare capotă și alte componente, revenire/anulare selector, păstrarea draftului, flux standalone, toate patru poziții mâner, copiere inclusiv fotografii, editare independentă, salvare 1/2/4 anunțuri, căutare după compatibilitate, vânzare fără duplicate, persistență și retur, dotări Ușă. Verifică importuri, compilare și regresii. Nu modifica main, nu refactoriza inutil, nu genera APK automat. Commit pe branch-ul de lucru și raport cu testele efectuate și limitările reale.
