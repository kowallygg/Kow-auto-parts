# KOW AUTO PARTS — R16
## Plan de corecții aprobat
Acest document descrie cerințe, nu implementare. R16 completează R1–R15 și prevalează numai unde modifică explicit o cerință anterioară. Lucru exclusiv pe codex/plan-modificari. Nu modifica main și nu porni build APK.

## 1. Confirmare QR din tastatură
- OK/Done pe tastatura numerică execută exact validarea existentă și închide tastatura la succes. Dacă funcționează fiabil pe Android și iOS, elimină confirmarea separată; altfel păstrează ✓ compact în dreapta câmpului (inclusiv fallback pentru tastatura numerică iOS).
- Cod invalid sau duplicat: eroare, fără confirmare. Păstrează regulile R15 KOW-1…KOW-99999999, unicitatea, codurile istorice și resetarea confirmării la editare.
- Toate câmpurile dedicate QR, nu căutarea generală.

## 2. Patru acțiuni foto/QR
- Un singur rând, patru butoane egale: Cameră, Galerie, Scanează QR, QR din galerie, în această ordine.
- Ultima pictogramă: același simbol QR ca la scanare, cu săgeată verde în sus suprapusă în dreapta jos.
- Conform punctului 9, simbol sus și denumire mică dedesubt. Păstrează funcțiile și accesibilitatea.

## 3. Selector Portbagaj/Hayon
- Cele șase carduri pătrate egale, două coloane, fundal pagină negru, carduri albe.
- Folosește cele șase imagini originale din assets/hayon/; fără regenerare. Elimină containerul gri interior. Desenul ocupă aproximativ 90% din lățimea cardului; decupează doar marginile goale dacă este necesar, fără deformare.
- Denumire centrată jos, maximum două rânduri dacă este posibil. Întregul card este apăsabil. Păstrează navigarea către tipul corect.

## 4. Ascundere coduri generale
- Elimină vizual Cod OEM și Cod producător, inclusiv plusurile și spațiile aferente, la Capotă față, Aripă față, Aripă spate, Uși și toate cele șase tipuri Portbagaj/Hayon.
- Aplică aceeași regulă centralizată în formularele specifice și AddPartScreen, adăugare și editare.
- Farurile păstrează ambele coduri. Codurile dotărilor și accesoriilor rămân. Față completă păstrează regula R15. Nu șterge date istorice, nu modifica alte categorii.

## 5. Dotări și accesorii compacte
- Checkbox și denumire pe un rând; fără chenare interioare redundante sau spații mari. Rânduri nebifate compacte.
- Câmp aproape pe toată lățimea, placeholder gri exact „Cod dotare Nr. 1”, „Cod dotare Nr. 2” etc., numerotare automată pe exemplar fizic.
- Plus negru lângă câmp adaugă cod suplimentar aceluiași exemplar. Plus verde adaugă exemplar fizic nou, nu cod.
- Fiecare exemplar are coduri și fotografii independente. Cameră, Galerie, Asociază poze, Ștergere roșie și plus verde pe un rând compact; plus verde doar la ultimul exemplar, cele precedente au patru acțiuni. Stil conform punctului 9 pentru acțiunile foto.
- Aplică universal, păstrează funcționalitatea, zonele de atingere și accesibilitatea.

## 6. Locații
- Combină Curte cu Afară. Patru butoane egale pe un rând: Depozit (warehouse), Afară (sun), Pe mașină (car-front), Altă zonă (map-pin).
- Simbol sus, denumire mică în interior jos, fără creșterea înălțimii; verde pentru selecție.
- Depozit/Afară: Raft, Coloană, Nivel; Pe mașină: selectare mașină; Altă zonă: text manual.
- Normalizează locațiile existente Curte la Afară fără pierderea detaliilor, inclusiv componente și ansambluri. Migrare sigură și repetabilă; păstrează istoricul. Verifică filtre, căutare, editare, afișare și liste memorate. Nu crea locații fictive.
- Aplică universal.

## 7. Lunetă încălzită
- Elimină bifa din Hayon cu lunetă fixă, Hayon cu lunetă independentă și Hayon divizat orizontal, la adăugare/editare.
- Păstrează Lunetă fumurie, Ștergător lunetă și restul caracteristicilor/accesoriilor. Nu șterge date istorice.

## 8. Asociere fotografii componente
- În formularul fiecărei componente: Cameră, Galerie, Asociază poze (paperclip), butoane egale cu denumiri mici.
- Asociază poze deschide toate fotografiile încărcate inițial în AddPartScreen, inclusiv înainte de salvarea ansamblului. Selectare multiplă, confirmare/anulare, afișare în galeria componentei.
- Aceeași fotografie poate fi asociată mai multor componente fără duplicarea fișierului; păstrează galeria părinte și eliminarea sigură a asocierilor.
- Reutilizează sistemul Față completă pentru hayon, lunetă independentă, hayon superior/inferior, uși spate laterale și toate ansamblurile actuale/viitoare. Păstrează pozele existente și fluxurile de editare/vânzare.

## 9. Standard vizual acțiuni foto și QR
- Componentă reutilizabilă: pictogramă sus, text mic jos în interiorul butonului, colțuri rotunjite, dimensiuni egale și compacte, fără chenare duble.
- Aplică în toate formularele, componentele și dotările. Păstrează ordinea și rândul unic din punctul 2; trei acțiuni foto pe un rând unde există asociere.
- Nu transforma confirmarea QR compactă din punctul 1 într-un buton mare. Păstrează semnificația și funcția fiecărei acțiuni.

## 10. Preț și cantitate
- Universal unde există ambele: un card fără titlu, un rând: [Preț] [€] [Lei] [Cantitate]. Preț stânga, cantitate dreapta, monedă între ele.
- Denumiri gri în interiorul câmpurilor, fără titlul bold „Preț și cantitate”. Moneda selectată negru, cealaltă albă. Doar € și Lei, fără simbol inventat. Păstrează validarea, valorile și monedele istorice conform R14; fără conversie automată.
- Hayon cu lunetă independentă: ascunde locația duplicată din AddPartScreen, deoarece locația este stabilită în formularul specific. Păstrează sursa de adevăr și locațiile individuale.
- Pentru acest tip elimină rubrica Cost achiziție ansamblu din formular, fără ștergerea costurilor existente sau afectarea rapoartelor.

## 11. AddPartScreen minimalist
- Elimină titlurile cardurilor și numerotarea secțiunilor (Proveniență, Categoria principală, Datele piesei etc.). Păstrează câmpurile, denumirile gri interioare, etichetele mici ale pictogramelor, butonul + de categorie și toate acțiunile.
- Elimină spațiile rezultate; păstrează mesajele necesare de eroare și confirmare. Nu elimina funcționalități.

## 12. Selector stare piesă
- Un singur rând cu trei butoane exact egale ca lățime și înălțime: Completă | Goală | □ Incomplet.
- Elimină săgețile, păstrează verde pentru starea selectată. Al treilea păstrează checkbox-ul funcțional și logica existentă, nu devine o stare exclusivă nouă.
- Elimină spațiul inutil înaintea rubricilor următoare. Aplică universal tuturor formularelor cu acest selector.

## 13. Categorii și subcategorii
- Extinde principiul punctului 3 la toate categoriile și subcategoriile, AddPartScreen și navigarea prin stoc.
- Imaginile originale ocupă aproape întreaga suprafață disponibilă (aprox. 90% din lățime), fără dreptunghi gri separat; imaginea pare așezată direct pe buton. Dacă fundalul este încorporat în imagine, tratează-l fără a deteriora piesa. Fără deformare.
- Denumire centrată jos; păstrează cardurile pătrate egale, numărul de coloane existent și selecția roșie. Nu schimba ordinea sau navigarea.

## Implementare și verificare
- Inspectează codul actual înainte de modificare. Reutilizează componentele existente, centralizează regulile comune, evită refactorizările fără legătură.
- Păstrează datele, identificatorii, fotografiile, QR, stocul, istoricul, vânzările, retururile, proveniența și relațiile dintre ansambluri și componente. Nu introduce dubluri.
- Verifică toate cele 13 puncte la adăugare și editare unde sunt aplicabile, inclusiv ecrane înguste, Android/iOS, tastatură numerică, asociere foto înainte de salvare, locații istorice Curte, coduri istorice, faruri și accesorii.
- Rulează testele existente și adaugă teste relevante pentru reguli/migrare; raportează separat verificările vizuale sau pe dispozitiv care nu pot fi efectuate.
- La implementare, raportează fiecare punct realizat, fișierele schimbate, testele și eventualele blocaje. Nu declara testare pe dispozitiv fără efectuarea ei.
- Acest commit conține doar planul; implementarea necesită solicitare separată.
