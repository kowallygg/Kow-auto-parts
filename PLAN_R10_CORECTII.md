# R10 — Aprobat pentru implementare
Lucrează exclusiv pe codex/plan-modificari. Păstrează R6–R9, modulele separate și main neatins.
## 1. Poziția accesoriilor
Implicit ascunsă. Afișează numai pentru dotări cu exemplare identice montabile în poziții diferite și fără poziție deja în denumire; configurează explicit per dotare. La Bară spate exclusiv Ornament evacuare, Bandou bară spate, Ornament cromat, Scut inferior, Ghidaje laterale. Ascunde inclusiv la senzor deschidere cu piciorul, antenă Keyless, instalație electrică, modul electronic. Păstrează sistemul special PDC și pozițiile prestabilite salvate automat.
## 2. Denumire automată
La salvarea formularului specific și revenirea în Adaugă piesă, completează Denumire piesă cu numele subcategoriei dacă nu a fost editată manual. Permite modificarea și ștergerea manuală; nu suprascrie ulterior intenția utilizatorului.
## 3. Poziția piesei
Automat Față pentru Bară față, Capotă față și Parbriz; Spate pentru Bară spate, Portbagaj/Hayon și Lunetă. Pentru celelalte (aripi, uși, faruri, oglinzi, stopuri etc.) selectare manuală multiplă unde relevantă, folosind pozițiile existente. Păstrează compatibilitatea cu datele vechi și afișarea/căutarea pozițiilor. Nu confunda poziția piesei cu poziția accesoriului.
## 4. Navigare
Elimină butoanele Alege subcategoria și Editează datele specifice din formularul principal. Păstrează textul subcategoriei selectate. Apăsarea categoriei și apoi aceleiași subcategorii redeschide formularul cu datele existente, fără resetare.
## 5. Căutare
În toate căutările de piese evidențiază exact fragmentul găsit cu fundal roșu și text alb, inclusiv potriviri parțiale, indiferent de majuscule. Dacă potrivirea este într-un câmp neafișat pe card, arată eticheta câmpului și valoarea reală găsită (coduri, accesorii, compatibilități, model, tip etc.). Folosește aceeași logică de potrivire ca motorul de căutare; nu inventa explicații sau valori. Verifică exemplul FR și potrivirile în mai multe câmpuri.
## 6. Aripă față
Elimină rubrica Tip aripă (Standard/Sport/Lățită). Nu șterge date istorice.
## 7. Portbagaj/Hayon
Adaugă imediat după Buton portbagaj (Buton deschidere exterior) dotarea distinctă Buton portbagaj + iluminare număr, cu coduri și fotografii proprii, fără poziție. Păstrează celelalte dotări aprobate; evită dublarea contabilizării aceluiași ansamblu fizic cu modulul comun existent.
## 8. Ușă — audio
Adaugă Difuzor normal înainte de Difuzor bass. Pentru Difuzor normal, Difuzor bass, Difuzor medii și Tweeter, la fiecare exemplar bifat afișează câmp Marcă / model difuzor lângă coduri, cu valori memorate automat și sugestii (ex. Standard, Bose, Harman Kardon). Păstrează valoarea la editare, căutare, vânzare individuală și De postat. Reutilizează componentele comune.
## 9. Culoare
Ascunde Culoare și Cod vopsea pentru piese nevopsite, inclusiv Carenaj roată, Scuturi, Grilă, Geamuri, Trapă/Plafon panoramic. Păstrează la Bară față/spate, Aripi, Capotă, Hayon, Uși, Praguri, Oglinzi. Configurează per subcategorie și aplică atât în formularul principal cât și în identificarea specifică. Nu șterge date existente; câmpurile ascunse nu trebuie să blocheze salvarea.
## Verificări
Inspectează implementarea actuală. Nu efectua refactorizări necerute. Testează toate cele nouă corecții, persistența, editarea, căutarea, vânzările selective, ciornele, retururile și regresiile R6–R9. Rulează testele existente și adaugă teste relevante. Raportează fișierele schimbate, rezultatele și blocajele. Nu porni build APK înainte de raport.
