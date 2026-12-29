# KOW AUTO PARTS — R17
## Organizare generală și uniformizare
Plan aprobat, separat de R16. Nu reprezintă implementare. Categoria Caroserie și exterior rămâne neschimbată după implementarea și validarea R16. Nu începe alte categorii.

## 1. Observație: performanță la pornire — AMÂNAT
Aplicația încarcă lent stocul și datele la pornire pe telefonul actual. Cauza nu este confirmată. Se va retesta pe un telefon mai performant. Nu modifica acum codul pentru această observație. Dacă persistă, investighează timpii de pornire, încărcarea datelor și fotografiilor, memoria, baza de date și căutarea.

## 2. Eroare critică HomeScreen
- După introducerea textului, când încearcă să afișeze rezultatele, aplicația se închide. Căutarea din StockScreen pare să funcționeze.
- Compară implementările, investighează logurile și modificările recente, inclusiv randarea rezultatelor, evidențierea roșie, componentele/dotările și datele lipsă. Cauza exactă nu este încă stabilită.
- Remediază fără schimbarea inutilă a algoritmului, fără regresii în StockScreen. Păstrează rezultatele complete, scroll natural, X de ștergere, resetarea la părăsirea Home, navigarea către piesa corectă și toate cerințele anterioare.
- Testează căutări cu/fără rezultate, date incomplete, componente, tastare rapidă și deschiderea rezultatului.

## 3. Redesign Rapoarte (SalesScreen)
Design aprobat: fundal negru, carduri albe, sume mari, verde încasări/rezultat pozitiv, roșu costuri/rezultat negativ. Informații esențiale la vedere, detalii la apăsare. Patru taburi sus, selecție roșie și glisare orizontală sincronizată; scroll vertical independent. Filtre specifice fiecărui tab, conform punctului 5. Păstrează navigarea, datele și operațiunile existente. Exemplele vizuale discutate au folosit date fictive, nu valori reale.

### Vânzări
- Selector perioadă, implicit luna aceasta în propunerea aprobată.
- Card încasări totale cu sumă mare, număr vânzări, bucăți vândute și grafic al încasărilor în perioada selectată, cu axe/date reale.
- Căutare și buton Filtre, criterii active compacte, sortare.
- Istoric grupat pe zile, descrescător implicit. Card compact: fotografie reală a piesei (fallback dacă lipsește), denumire, marcă/model, oră dacă există, sumă verde, săgeată.
- Apăsarea deschide detaliile existente: client, telefon, proveniență, editare, anulare/retur și celelalte operațiuni existente.
- Totaluri, număr rezultate și grafic sincronizate cu selecția; retururile nu dublează încasările.

### Mașini
- Căutare și filtre.
- Card apăsabil: fotografie mașină, marcă/model, an, motor/cod motor.
- Grilă 2x2: Investiție (roșu), Încasări (verde), Profit (verde pozitiv/roșu negativ), Valoare stoc rămas.
- Denumirea aprobată este exact „Profit”, nu „Sold investiție”. Calcul: încasări minus investiția înregistrată; nu include stocul nevândut. Dacă există cost comun de lot nealocat, indică discret că rezultatul este înainte de acel cost și nu reprezintă profitul final.
- Bară de recuperare a investiției și procent real (poate depăși 100%, bara vizuală plafonată la 100%). Cost zero/necunoscut: nu inventa procent.
- Detalii la apăsare: cheltuieli, vânzări, stoc rămas, proveniență lot și costuri individuale/comune distincte.

### Loturi
- Card apăsabil: denumire lot, număr piese și vândute.
- Grilă 2x2: Investiție totală, Încasări, Rămas de recuperat, Valoare stoc rămas. Bară și procent de recuperare.
- Detalii la apăsare: achiziție, transport, taxe, alte cheltuieli, mașini asociate, vânzări și stoc rămas.
- Include costurile relevante ale lotului și mașinilor asociate o singură dată; nu dubla costul comun sau încasările atribuite ambelor entități.

### General
- Selector perioadă; propunerea aprobată arată Toată perioada.
- Card principal: Sold investiții și încasări / rezultat financiar, sumă mare colorată după semn, încasări totale și investiții totale. Integrează cheltuielile generale distinct conform punctului 4.
- Grilă 2x2: Valoare stoc, Piese în stoc, Mașini donatoare, Loturi.
- Grafic evoluție financiară cu încasări verzi și cheltuieli roșii, date reale.
- Elimină explicațiile lungi și rândurile repetitive din lista principală; păstrează clarificările contabile necesare în detalii.
- Separă fluxurile perioadei selectate de situația curentă a stocului. Valoarea stocului este estimată din prețurile disponibile, nu profit realizat. Semnalează prețuri/costuri/cursuri lipsă, fără a le prezenta drept zero confirmat.
- Păstrează cursurile salvate la tranzacții; nu însuma monede diferite fără conversie validă. Nu dubla cheltuieli directe deja incluse în investiții, vânzări sau componente ale ansamblurilor. Vânzările fără proveniență rămân incluse în totalul general.

## 4. Pagină nouă Cheltuieli
- Buton permanent „Cheltuieli” pe HomeScreen, pictogramă portofel, card alb. Poziția exactă între butoanele existente nu a fost stabilită.
- Pagină: selector perioadă, total cheltuieli roșu și număr înregistrări, buton verde Adaugă cheltuială, istoric grupat pe zile, carduri compacte cu pictogramă, denumire, cantitate/detalii și sumă roșie. Căutare/filtre conform punctului 5.
- Formular: Denumire cheltuială cu + și memorare automată a denumirilor noi, Furnizor opțional, Sumă, € / Lei, Cantitate, Dată, Observații opționale, fotografiere bon și adăugare bon din galerie, Salvează cheltuiala.
- Suma reprezintă totalul cheltuielii înregistrate; cantitatea este informativă, nu multiplica automat suma. Păstrează fotografiile bonurilor/facturilor și permite editare/ștergere cu confirmare.
- Denumiri predefinite: Folie de ambalare, Cartoane, Scotch, Folie cu bule, Etichete QR, Consumabile, Scule și echipamente, Combustibil, Curierat, Alte cheltuieli.
- NU include Chirie sau Curent electric în lista predefinită, conform corecției utilizatorului.
- Integrare automată în General: Încasări − Investiții − Cheltuieli generale = Rezultat financiar. Cheltuielile generale sunt distincte de cele asociate mașinilor/loturilor; reutilizează modelul existent unde este posibil, fără dublă contabilizare. Pentru EUR păstrează cursul tranzacției conform sistemului existent.

## 5. Sistem universal de filtrare — prototip aprobat
- Aplică la Vânzări, Stoc, Mașini, Loturi și Cheltuieli. O componentă modulară reutilizabilă, configurabilă pe ecran, cu criterii relevante și date reale.
- Pe pagina principală a fiecărui ecran: căutare, buton Filtre cu numărul criteriilor/valorilor active, selector perioadă unde este relevant, sortare compactă. Nu afișa permanent toate rubricile de filtrare.
- Filtre deschide pagină/panou separat, cu grupuri pliabile: denumire, rezumat selecție sau „Toate”, săgeată. Checkbox-uri pentru selecție multiplă; un grup deschis la un moment dat conform prototipului.
- Selecție temporară până la aplicare. X/înapoi închide fără aplicarea modificărilor nesalvate. Resetează golește selecția temporară. Buton „Arată N rezultate” cu număr calculat înainte de aplicare.
- După aplicare: criterii active sub formă de etichete compacte cu X individual și Șterge toate. Actualizează lista și totalurile imediat la eliminarea unui criteriu.
- Marcă → Model dependent; Categorie → Subcategorie dependent. Elimină selecțiile devenite incompatibile. OR în același grup, AND între grupuri și căutare/perioadă. Opțiuni din date reale, nu liste fictive. Păstrează contextul categoriei în Stoc.
- Preț: minim/maxim numeric, limite opționale, validare interval și monedă comparabilă. Mesaj clar pentru zero rezultate.
- Vânzări: perioade Astăzi, Ieri, Ultimele 7 zile, Luna aceasta, Luna trecută, Anul acesta, Anul trecut, Toată perioada, interval personalizat; marcă, model, categorie, subcategorie, proveniență (mașină/lot/individuală și entitatea concretă), client, preț. Căutarea include denumire, OEM, QR, nume client și telefon. Sortare recent/vechi/preț crescător/descrescător.
- Păstrează criteriile existente relevante din R13 și adaptează-le celorlalte ecrane, fără a introduce filtre fără date. Stoc păstrează filtrele de motorizare, an, coduri, poziție, stare, locație etc. Mașini/Loturi/Cheltuieli folosesc criteriile relevante proprii.
- Totalurile, graficele și numărul rezultatelor reflectă selecția. Păstrează filtrele independente între pagini.
- Prototipul aprobat a demonstrat filtrarea reală pe șase vânzări fictive, dependența BMW → F10/F30, selecție multiplă, interval de preț, eliminare individuală, resetare și număr de rezultate. Nu introduce datele demonstrative în aplicație.

## Reguli generale și verificare
- R17 se implementează după R16; păstrează R1–R16, datele, QR, fotografiile, stocul, relațiile, istoricul, retururile și proveniența.
- Lucru modular, reutilizabil, fără refactorizări inutile. Verifică calculele financiare cu retururi, loturi cu mașini, cheltuieli directe și generale, monede diferite și date lipsă. Testează filtrele, navigarea, ecranele înguste și căutarea Home.
- Observația 1 rămâne amânată. Nu pretinde testare pe dispozitiv dacă nu a fost efectuată.
- Acest document este doar planul aprobat. Nu modifica main, nu porni build și nu implementa fără solicitare separată.
