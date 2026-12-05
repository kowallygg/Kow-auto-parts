# R7 — Subcategorii Caroserie și exterior
Document de lucru. Bara spate aprobată; restul subcategoriilor urmează. NU implementa și NU porni build până la aprobarea finală GATA pentru întregul lot.

## Bară spate
Modul separat propus: forms/caroserie/BaraSpateForm.js. Reutilizează componentele comune și structura generală Bara față, fără modificarea formularului Bara față sau a designului aprobat R6. Păstrează câmpurile generale, tip bară dependent de marcă/model, stare completă/incompletă/goală, compatibilități, proveniență, lot, coduri, fotografii, preț, cantitate, locație, QR.

### Dotări aprobate (numerotare originală)
- Electronică: 1 Senzori parcare PDC; 2 Senzori Park Assist; 3 Radar lateral stânga; 4 Radar lateral dreapta; 5 Radar trafic transversal spate; 6 Senzori avertizare coliziune spate; 8 Cameră 360° spate; 9 Senzor deschidere portbagaj cu piciorul; 10 Antenă Keyless; 11 Instalație electrică; 12 Modul electronic.
- Iluminare: 14 Catadioptru stânga; 15 Catadioptru dreapta; 21 Iluminare număr înmatriculare.
- Difuzoare și evacuare: 23 Difuzor bară spate; 24 Spoiler inferior; 28–30 Ornament evacuare (o singură dotare, multiple exemplare, poziții opționale).
- Remorcare: 32 Capac cârlig remorcare; câmp Da/Nu pentru mașină echipată cu cârlig de remorcă (nu este accesoriu de vândut).
- Estetică: 38 Bandou bară spate; 39 Ornament cromat.
- Suporturi și protecții: 44 Absorbant impact (polistiren); 45 Armătură bară spate; 46 Suport lateral stânga; 47 Suport lateral dreapta; 48 Suport central; 49 Scut inferior bară spate; 50 Ghidaje laterale.
- Dotări suplimentare memorate automat, specifice subcategoriei.

Eliminate explicit: 7,13,16,17,18,19,20,22,25,26,27,31,33,34,35,36,37,40,41,42,43. Nu introduce rubricile Configurație evacuare sau Decupaj pentru cârlig.

### Comportament
Checkboxuri, coduri multiple cu plus discret, exemplare și poziții, fotografii cameră/galerie/asociere/eliminare, PDC cu grupuri și poziții conform sistemului existent. Păstrează memorarea, căutarea după cod, WhatsApp, vânzarea completă/goală/selectivă, generarea ciornelor pentru accesorii rămase, retururi și istoricul. Integrare minimă în navigare și registrul formularelor; fără refactorizări necerute. Testează regresiile la aprobarea finală.

## Aripă față — aprobată
Modul separat: forms/caroserie/AripaFataForm.js. Reutilizează rubricile și componentele generale existente, designul aprobat R6, fără modificarea formularelor altor subcategorii.
### Rubrici specifice
- Poziție: Stânga / Dreapta.
- Material: listă predefinită, doar selectare: Plastic / Metal / Aluminiu.
- Tip aripă: Standard / Sport / Lățită; valori noi memorate automat.
- Denumirile rubricilor în interiorul câmpurilor, conform stilului aprobat.
Nu introduce rubricile Orificiu semnalizare și Orificiu grilă ventilație.
### Dotări standard (10)
- Electronică și iluminare: Semnalizator lateral; Cameră laterală; Side Marker.
- Estetică și ventilație: Grilă / ornament ventilație (o singură dotare); Emblemă; Bandou aripă; Ornament cromat; Conductă de aer.
- Suporturi: Suport (o singură dotare, multiple exemplare și poziții opționale); Suport prindere bară.
- Dotări suplimentare cu memorare automată specifică subcategoriei.
Nu include implicit Senzor Park Assist, Instalație electrică, Extensie aripă, Suport prindere far, Carenaj roată, Izolație fonică aripă, Protecție interioară aripă, Apărătoare noroi. Suport superior/inferior sunt reunite în Suport. Grilă ventilație și Ornament grilă ventilație sunt reunite.
Nu introduce lista de defecte predefinite; păstrează descrierea defectelor existentă.
### Comportament
Reutilizează codurile multiple, checkboxurile compacte, exemplarele, fotografiile individuale, memorarea, compatibilitățile, căutarea, WhatsApp, vânzarea selectivă și ciornele, stocul, retururile și istoricul existente. Integrare minimă; fără refactorizări necerute.
Aprobarea acestei subcategorii autorizează doar documentarea, nu implementarea sau build-ul. Așteaptă GATA pentru întregul lot.

## Aripă spate — aprobată
Folosește exclusiv formularul general Adaugă piesă existent. Fără modul special, rubrici sau dotări suplimentare.

## Capotă față — aprobată
Modul separat forms/caroserie/CapotaFataForm.js. Rubrici generale existente, Material (Metal, Aluminiu, Plastic, Carbon), două butoane independente Facelift și Non-facelift, ambele selectabile simultan sau niciunul dacă necunoscut. Salvează și permite căutarea după aceste informații. Fără Tip capotă.
Dotări:
- Balama stânga, Balama dreapta, imediat după acestea bifă Balamale active (protecție pietoni), doar atribut boolean fără coduri, fotografii, exemplare sau vânzare separată.
- Amortizor capotă, Cârlig închidere.
- Duze spălare parbriz, cu bife interne Duze încălzite și Furtunuri spălare (nu accesorii separate).
- Izolație fonică capotă, Emblemă, Grilă radiator.
- Dotări suplimentare memorate automat.
Eliminate din lista propusă: 4,5,7,12,16,17,18,19,20; 8 transformat în atribut Balamale active; 11 integrat în 9 ca bifă. Reutilizează componentele comune, coduri multiple, fotografii, exemplare, vânzare completă/goală/selectivă și ciorne, fără modificarea altor formulare. Așteaptă aprobarea finală a întregului lot înainte de implementare/build.
