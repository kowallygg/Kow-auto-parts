# R18 — Setări și administrare KOW AUTO PARTS
Toate cele 12 secțiuni aprobate ca direcție. Detaliile tehnice de mai jos sunt propuneri de implementare. După R16 și R17, verifică starea reală a codului. Fundal negru, carduri albe compacte, pictogramă, titlu, descriere scurtă, săgeată. Pagini modulare, navigare înapoi, filtre comune R17. Nu modifica main și nu porni build.

## 1. Bază de date
Statistici reale: piese, mașini, loturi, vânzări, fotografii, spațiu. Backup local manual complet ZIP portabil Android/iOS, export prin selectorul de fișiere/share sheet, import offline. Opțional backup fără fotografii (avertisment explicit), protecție cu parolă prin criptare autentificată, fără parole în clar. Include toate entitățile, relațiile, QR, istoricul, retururile, arhiva, cheltuielile, contactele, master lists, configurațiile formularelor, setările nesensibile și fotografiile cu referințe portabile; exclude tokenuri și secrete. Manifest cu versiune schemă, dată, checksum-uri, căi relative. Snapshot consistent, streaming pentru arhive mari, progres, anulare, verificare spațiu. Protejează importul de path traversal, arhive excesive și fișiere invalide. Verifică integritatea, compatibilitatea, relațiile și migrarea înainte de restaurare. Previzualizare, confirmare explicită înlocuire, backup al datelor curente, restaurare atomică cu rollback și fără ștergere prematură. Backup fără poze nu promite recuperarea lor. Istoric backupuri, frecvență zilnică configurabilă, oră preferată 23:00, Wi-Fi, retenție 7 configurabilă; nu garanta execuție în fundal, afișează ultima reușită și erori, fallback la deschiderea aplicației. Nu șterge copii externe fără acord. Sincronizarea telefon/laptop/tabletă necesită backend, autentificare, conflicte, versiuni, tombstones, fotografii și criptare; pregătește arhitectura, nu simula serviciu funcțional dacă infrastructura lipsește.

## 2. Administrare categorii
Arbore categorii/subcategorii, căutare, adăugare, redenumire, reorganizare, mutare piese cu previzualizare și confirmare. ID-uri stabile, fără pierdere de formulare specifice, imagini, relații sau istoric. Blochează ștergerea categoriilor utilizate până la migrare validată; arhivare preferată. Nu schimba automat categoria pieselor dacă schema destinației este incompatibilă.

## 3. Date memorate
Mărci, modele dependente, motorizări, coduri motor, ani, culori/coduri, producători, dotări, opțiuni, alte informații și celelalte liste existente. Căutare, adăugare, corectare, unire duplicate cu previzualizare impact, confirmare și actualizare referințe. Păstrează istoricul tranzacțiilor și dependențele; nu uni automat valori ambigue. Arhivare pentru valori utilizate.

## 4. Administrare locații
Depozit, Afară, Pe mașină, Altă zonă conform R16. Raft/Coloană/Nivel, redenumire și administrare liste. Mutare în masă după categorie/subcategorie sau locație, alegere destinație, număr și listă afectate, confirmare, operație atomică. Respectă locațiile individuale ale componentelor, nu modifica vânzările istorice și nu muta piese deja vândute. Separă preferințele pentru piese noi de mutarea stocului existent.

## 5. Administrare QR
Căutare, scanare, listă fără QR, verificare duplicate, legături către piesă/componentă, remediere explicită fără reasignare automată. Păstrează KOW-1…KOW-99999999 și compatibilitatea legacy R15. Inventar fizic: sesiune, scanări unice, găsit/negăsit/necunoscut, progres, raport și confirmare închidere. Negăsit nu înseamnă vândut sau șters. Nu modifica stocul automat.

## 6. Configurare formulare
Editor modular pentru categorii și subcategorii, rubrici și dotări noi fără build pentru tipuri suportate: text, număr, checkbox, select, multiselect; ordine, etichetă, opțional/obligatoriu, valori memorate. ID-uri stabile, versiuni schemă, previzualizare, validare, salvare și arhivare câmpuri fără pierdere valori istorice. Protejează câmpurile de sistem (QR, identitate, relații, preț, locație etc.) și logica specială a ansamblurilor; nu promite că orice logică nouă poate fi creată fără cod. Compatibilitate add/edit/detail/search/export și backup; fără executare cod arbitrar.

## 7. Setări financiare
Monedă principală de raportare, EUR/Lei, cursuri configurabile, păstrare curs istoric și monede legacy, fără conversie retroactivă automată. Tipuri cheltuieli R17 (fără Chirie și Curent electric predefinite), administrare denumiri. Configurare afișare rapoarte fără alterare tranzacții. Distinge curs lipsă de zero, evită dublă contabilizare și stoc tratat ca profit.

## 8. Clienți și furnizori
Listă căutabilă, nume, telefon și date existente, adăugare/editare, istoric tranzacții, unire duplicate confirmată, arhivare în loc de ștergere referințe. Păstrează datele istorice ale vânzărilor și confidențialitatea.

## 9. Import și export
Export CSV și Excel pentru stoc, vânzări, rapoarte, cu filtre și coloane relevante, monede, identificatori, coduri și proveniență. Protecție CSV formula injection. Import generic cu mapare coloane, previzualizare, validare, raport erori, deduplicare explicită și tranzacție/rollback; nu suprascrie fără confirmare. Backup ZIP rămâne mecanism distinct pentru restaurare completă. Integrarea PieseAuto.ro rămâne etapă viitoare după finalizarea aplicației de bază și obținerea documentației CSV reale; nu implementa integrarea acum.

## 10. Securitate
Blocare opțională PIN și biometrie disponibilă pe dispozitiv, fallback PIN, blocare după inactivitate configurabilă, stocare securizată a secretelor, limitare încercări, mecanism de recuperare sigur fără ștergere automată a datelor. Nu exporta PIN/tokenuri în backup. Nu pretinde criptare integrală a bazei dacă nu există.

## 11. Spațiu de stocare
Statistici bază, fotografii, cache, backupuri locale; verificare referințe, fișiere lipsă și potențial neutilizate. Curățare cache sigură, previzualizare înainte de ștergere fișiere, protejează pozele partajate între componente, arhivă, vânzări, retururi și drafturi. Nu șterge fotografii originale sau backupuri automat.

## 12. Despre aplicație
Versiune/build real, ultima actualizare dacă disponibilă, informații tehnice și diagnostic fără secrete, export diagnostic cu acord. Nu simula actualizări disponibile.

## Verificare
Audit R1–R17 și compatibilitate date. Teste automate pentru backup/restaurare, migrare, corupție, arhive malițioase, rollback, fotografii, mutări în masă, QR, formulare dinamice, import/export, calcule și permisiuni. Testare Android/iOS și arhive mari pe dispozitive reale când disponibile; raportează explicit ce nu s-a testat. Nu activa servicii externe fără configurare și acord. Nu marca funcții drept implementate dacă sunt doar UI sau infrastructură pregătită.
