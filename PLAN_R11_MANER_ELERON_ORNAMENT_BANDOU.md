# R11 — Mâner exterior, Eleron, Ornament exterior, Bandou
Documentație aprobată. Implementare ulterioară împreună cu PLAN_R11_CORECTII.md, PLAN_R11_FARURI.md și PLAN_R11_STOPURI.md. Nu implementa sau construi APK acum. Main neatins.

## Mâner exterior
Formular specific separat, design comun R11.
Identificare comună: marcă, model dependent de marcă, an fabricație, culoare, cod culoare, compatibilități, coduri OEM/producător multiple sincronizate cu formularul general unde se aplică. Facelift și Non-Facelift independente. Elimină bifele OEM și Set complet din cardul de identificare (nu elimina câmpul Cod OEM). Fără secțiune Tipuri, Stare sau Defecte.
Configurație mașină 2 sau 4 uși; poziții individuale Față stânga, Față dreapta și, pentru 4 uși, Spate stânga, Spate dreapta. Set complet în secțiunea configurației selectează toate pozițiile disponibile, nu în identificare. Permite subseturi. Fiecare mâner selectat are propriile coduri OEM/producător multiple, fotografii, caracteristici și dotări, independent de celelalte.
Caracteristici individuale, simple bife:
- Keyless Entry
- Iluminare integrată
- Orificiu pentru butuc cheie
- Senzor tactil
- Buton închidere / deschidere
- Cromat
- Vopsit în culoarea caroseriei
Dotări demontabile individuale per mâner: Butuc cheie; Capac butuc. Dotări suplimentare cu denumiri memorate per subcategorie. Standard compact R11 pentru exemplare, coduri și fotografii; vânzare separată.
Poziția apare automat în descrierea din stoc. Permite vânzarea individuală a mânerelor și accesoriilor, păstrând datele aferente fiecărei poziții.

## Eleron
Subcategorie simplă, exclusiv AddPartScreen existent, exact ca Praguri/Grilă. Fără pagină specifică, tipuri, material, caracteristici, dotări demontabile sau stare de ansamblu. Păstrează toate câmpurile generale, inclusiv culoare și cod culoare. Această decizie înlocuiește integral propunerea anterioară de formular Eleron.

## Ornament exterior
Formular specific separat, design R11.
Tipuri (9):
- Ornament exterior geam
- Ornament stâlp ușă
- Ornament aripă
- Ornament bară
- Ornament portbagaj / hayon
- Ornament prag
- Ornament grilă
- Ornament capotă
- Ornament evacuare
Tip nou adăugabil și memorat automat.
Caracteristici (4), simple bife: Cromat; Negru lucios; Negru mat; Aluminiu satinat.
Fără bife OEM, Facelift, Non-Facelift, dotări demontabile, stare sau defecte predefinite. Codul OEM general rămâne.

## Bandou
Formular specific separat, design R11.
Tipuri (5):
- Bandou ușă
- Bandou aripă
- Bandou bară față
- Bandou bară spate
- Bandou portbagaj / hayon
Tip nou adăugabil și memorat automat.
Caracteristici (5), simple bife: Facelift; Non-Facelift; Cromat; Plastic nevopsit; Vopsit în culoarea caroseriei. Facelift și Non-Facelift independente.
Fără bifă OEM, dotări demontabile, stare sau defecte predefinite. Codul OEM general rămâne.

## Seturi Ornament exterior și Bandou
Sistem individual de poziții, adaptat tipului selectat; nu impune patru poziții tuturor tipurilor. Exemple: ușă/aripă — Față stânga/dreapta, Spate stânga/dreapta unde există; bară — Stânga, Central, Dreapta unde există. Permite orice subset disponibil. Fiecare piesă are caracteristici, coduri multiple și fotografii proprii, vânzare individuală. Tipul și poziția reală apar automat în descrierea din stoc, fără duplicarea poziției în AddPartScreen. Nu inventa poziții pentru tipuri noi; permite adaptarea la piesa reală.

## Reguli comune
Păstrează identificarea generală, proveniența, lotul, prețul, cantitatea, locația, QR, fotografiile, compatibilitățile, memorarea, căutarea, WhatsApp, vânzările, De postat și retururile. Sincronizează datele între formularul general și cel specific fără duplicări sau suprascrierea editărilor manuale. Vânzarea parțială păstrează datele pieselor rămase conform fluxului existent. Pentru ansamblurile de poziții distincte, nu confunda numărul de componente cu cantitatea ansamblului. Reutilizează componentele comune și designul compact R11. Nu modifica inutil alte subcategorii. Testează pozițiile, caracteristicile individuale, codurile/fotografiile, persistența și vânzările selective. Eleron nu primește formular specific.
