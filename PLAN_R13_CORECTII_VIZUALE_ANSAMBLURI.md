# R13 — Corecții vizuale ansambluri
Completează PLAN_R13_FATA_COMPLETA_PRET_QR_LOCATIE.md. Păstrează designul și funcționalitățile existente.

## 1. Cardul ansamblului părinte
În pagina de detalii a unei componente (de exemplu aripă găsită prin căutare), mută cardul existent cu denumirea ansamblului părinte și QR-ul acestuia imediat sub fotografia principală, înaintea celorlalte detalii. Cardul rămâne accesibil prin apăsare și deschide ansamblul corect. Elimină afișarea duplicată de la finalul paginii. Aplică universal tuturor componentelor din ansambluri. Piesele independente nu afișează cardul. Nu modifica mecanismul de căutare, care funcționează corect.

## 2. Orientarea Față completă
Inversează între ele imaginile existente ale aripilor stânga/dreapta și, separat, imaginile farurilor stânga/dreapta, conform corecției aprobate după captura din build. Nu înlocui resursele grafice cu alte modele. Reprezentarea este privită din fața mașinii: în stânga ecranului se află DREAPTA vehiculului, în dreapta ecranului STÂNGA vehiculului, raportat la sensul de mers. Adaugă deasupra ansamblului două etichete permanente albe, DREAPTA în stânga ecranului și STÂNGA în dreapta ecranului, direct pe fundalul existent, fără carduri sau chenare.
Verifică asocierea imaginilor, zonelor tactile, pozițiilor fizice și formularelor: apăsarea aripii/farului din dreapta vehiculului deschide componenta dreapta, iar cea din stânga deschide componenta stânga. Verifică și coerența pozițiilor carenajelor cu etichetele, fără modificări grafice suplimentare necerute. Nu inversa datele pieselor deja salvate; corectează reprezentarea și maparea UI, păstrând identitățile, QR-urile și istoricul. Aplică aceeași orientare la adăugare, editare și vizualizare. Păstrează celelalte pictograme, contururile dinamice și funcțiile existente.

## Verificări
Testează accesul la ansamblu din detaliile unei componente găsite prin căutare, lipsa cardului duplicat, orientarea și deschiderea tuturor pozițiilor laterale, inclusiv în editare. Nu modifica main și nu genera APK automat. Documentație aprobată, implementare ulterioară împreună cu restul R13.
