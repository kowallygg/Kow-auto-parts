# R13 — Față completă: prețuri, QR și locații
Cerințe aprobate, de implementat ulterior împreună cu restul corecțiilor R13. Nu reprezintă autorizare de build. Păstrează R12 și sistemul universal R11.

## Secțiune comună
La finalul formularului Față completă, înainte de salvare, adaugă secțiunea „Prețuri, QR și locații”, disponibilă identic la adăugare și editare. Carduri compacte extensibile pentru fiecare componentă fizică disponibilă, cu denumire, preț și rezumat locație vizibile când sunt restrânse. La extindere: preț individual, QR individual cu scanare folosind scannerul existent, locație completă. Nu afișa câmpuri pentru poziții lipsă sau vândute ca și cum ar fi disponibile. Păstrează designul existent.

## Prețuri
Preț individual editabil pentru fiecare componentă. Total automat al prețurilor individuale disponibile, actualizat imediat la modificări și vânzări. Indică explicit prețurile necompletate, fără a le considera preț zero. Respectă moneda și regulile financiare existente; nu aduna monede diferite fără conversie explicită. Preț ansamblu complet independent, introdus manual, poate fi mai mic, egal sau mai mare decât totalul. Afișează diferența față de total când valorile sunt comparabile. După vânzare parțială recalculează totalul rămas și permite revizuirea prețului ansamblului, fără a-l suprascrie automat. Vânzarea integrală sau individuală nu dublează stocul, costul ori încasările.

## QR
QR general al ansamblului și posibilitatea atribuirii unui QR distinct fiecărei componente, conform fluxului și validării existente. Scanare individuală direct din secțiune. Nu duplica QR-uri sau identități. La asocierea unei piese din stoc păstrează QR-ul existent. Căutarea și scanarea deschid piesa corectă și permit accesul la ansamblul părinte. Păstrează datele la revenirea din scanner.

## Locații individuale
Fiecare componentă poate fi depozitată independent, fără detașare din ansamblu. Reutilizează selectorul existent: Depozit/Afară -> Raft, Coloană, Nivel; Pe mașină -> selectare mașină; Altă zonă -> text. Reutilizează listele memorate și navigarea între câmpuri. Piesele asociate din stoc păstrează prețul, QR-ul și locația existente; orice modificare explicită actualizează aceeași entitate, nu o copie. Pentru piese noi locația comună poate fi implicită, dar individual editabilă.
Dacă toate componentele disponibile au aceeași locație completă, afișează acea locație în stocul ansamblului. Dacă diferă, afișează „Locații multiple”. În detalii afișează locația exactă a fiecărei componente. Nu trata locațiile necunoscute drept identice cu o locație cunoscută. Modificarea unei locații individuale nu mută celelalte piese.

## Arhitectură și verificări
Modul universal reutilizabil pentru viitoare ansambluri, fără implementarea acum a altor subcategorii. Datele din secțiune și formularele individuale folosesc aceeași sursă de adevăr. Persistă la salvare/editare, păstrează la vânzare selectivă, retur și dezmembrare conform fluxurilor existente. Testează preț ansamblu mai mic/egal/mai mare, total după vânzare, QR individual/general, locații diferite și identice, asociere din stoc, editare și persistență. Nu modifica main, nu genera APK automat, nu refactoriza inutil.
