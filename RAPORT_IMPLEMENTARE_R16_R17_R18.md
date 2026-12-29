# KOW AUTO PARTS — Audit și implementare R16–R18

Branch de lucru `codex/plan-modificari`. Baza auditului este `a20fe59`, care adaugă cele trei planuri peste R15. Aplicația păstrează inventarul în SQLite și listele, loturile, mașinile, cheltuielile și configurările în AsyncStorage. Exporturile Expo verifică pachetele JavaScript și resursele. APK-ul și celelalte pachete native nu au fost generate.

## R16 — Corecții

| # | Stare | Implementare și verificare |
|---|---|---|
| 1 | Parțial | `QrInput`, `Chrome`, `AddPartScreen` și `AssemblyCommercialFields` folosesc Done pentru confirmarea QR a piesei, ansamblului și componentei. ✓ rămâne pentru tastaturi fără Done. Returul, coșul și formularele cu mai multe mânere își validează QR-urile la acțiunea existentă. Compatibilitatea tastaturilor native rămâne de testat. |
| 2 | Implementat | `PhotoManager` și `ActionTile` afișează Camera, Galerie, Scanează QR și QR din galerie pe un rând, cu simbol QR și săgeată verde pentru galerie. Acțiunile reutilizează camera și decodarea existente. |
| 3 | Implementat | `CategoryTile`, `RubyControls`, `PartArt` și `AddPartScreen` păstrează cele șase PNG-uri și grila pătrată pe două coloane. Verificat la 320 și 390 px. |
| 4 | Implementat | `hideGeneralBodyCodes` guvernează identificarea generală și formularul special. Codurile istorice se păstrează la salvare, iar farurile și accesoriile își păstrează rubricile. Testele de ecran au fost actualizate pentru regulile aprobate. |
| 5 | Implementat în componenta comună | `ComponentForm`, `PhotoManager` și `ActionTile` compactează codurile numerotate și separă plusul pentru cod de plusul pentru exemplar. Testele verifică salvarea codurilor și fotografiilor. Rămâne de verificat confortul la atingere pentru rândurile cu cinci acțiuni pe telefon. |
| 6 | Implementat pentru stoc și ciorne | `LocationFields`, `partLocation` și `snapshot` folosesc patru tipuri. Migrarea Curte → Afară păstrează detaliile, relațiile și localizarea istorică din tranzacții. Test de idempotență și test vizual al rândului compact. |
| 7 | Implementat | `config/hayon.js` elimină bifa aprobată din cele trei formulare. Valorile istorice rămân salvate. Testele verifică schema actualizată și listele de accesorii. |
| 8 | Implementat în editorul de ansamblu | `AddPartScreen` și `PhotoManager` transmit galeria părintelui, permit selectarea multiplă și refolosesc referințele. Testele acoperă asocierea înainte de salvare și păstrarea după redeschidere. |
| 9 | Parțial | Acțiunile comune de foto și QR din formularele principale și dotări folosesc `ActionTile`. Unele controale specializate din scanare, retur și arhivă folosesc în continuare stilul lor existent. |
| 10 | Parțial | `AddPartScreen` afișează preț, EUR/Lei și cantitate pe un rând. Hayonul cu lunetă independentă are locația în formularul specific și ascunde costul de achiziție fără a-l șterge. Alte ecrane tranzacționale cu preț și cantitate nu sunt toate uniformizate. |
| 11 | Implementat pentru formularul general | `AddPartScreen` a eliminat titlurile numerotate și păstrează + de categorie, validările și navigarea. Titlul special al cardului QR rămâne în Față completă. |
| 12 | Implementat în selectorul comun | `SpecialFormFields` folosește un rând Completă, Goală, Incomplet. Bifa nu schimbă regulile de stare. Testele de salvare și editare au rulat. |
| 13 | Implementat în cardurile comune | `PartArt` și `RubyControls` folosesc zona extinsă fără fundal gri interior, text cu până la două linii și resursele originale. Nu s-au modificat fișierele grafice. Verificarea vizuală la 320 și 390 px a acoperit Hayon, nu toate categoriile cu resurse de proveniențe diferite. |

## R17 — Organizare și rapoarte

| # | Stare | Implementare și verificare |
|---|---|---|
| 1 | Amânat conform planului | Nu s-au introdus optimizări speculative pentru performanța la pornire. |
| 2 | Corectat pentru date incomplete reproduse în teste | `bodywork`, `componentTree`, `inventory`, `partSearch` și `App` tratează unități fără componente, elemente nule și valori neafișabile. Căutarea generală și filtrele pe Stoc rămân testate. Testul Acasă verifică rezultate, X, navigare și revenire. Cauza crash-ului de pe telefonul utilizatorului nu a putut fi confirmată fără logul de pe dispozitiv. |
| 3 Vânzări | Implementat cu limite vizuale | `SalesScreen`, `HistoryList` și `FinanceCards` folosesc luna curentă, selector de perioadă, sume, grafic și grupare pe zile, cu deschiderea operațiunilor existente. Graficul trasează sume RON pe date. Rândurile folosesc cardul de inventar existent și păstrează mai multe informații decât macheta compactă. |
| 3 Mașini | Implementat | `EntityReport` prezintă Investiție, Încasări, Profit și Stoc rămas, progres de recuperare și detalii. Costul comun explicit alocat este inclus doar la mașina respectivă, fără dublare în General. Veniturile și datele lipsă sunt tratate distinct. |
| 3 Loturi | Implementat | `EntityReport` prezintă investiția lotului și a mașinilor asociate, încasările, recuperarea, stocul disponibil și detaliile. Fiecare înregistrare de cheltuială și de vânzare intră o singură dată în calculul unui lot. |
| 3 General | Implementat cu limite de perioadă | `GeneralReport` și `reporting` separă încasările, investițiile, cheltuielile generale și stocul actual. Graficul grupează date reale. Selectorul oferă întreaga perioadă și luna curentă. |
| 4 | Implementat | `ExpensesScreen`, `HomeScreen`, `App`: pagină permanentă, creare/editare/ștergere confirmată, poze, denumiri memorate, furnizor, curs și total invariant la cantitate. Lista aprobată exclude Chirie și Curent electric. Cheltuielile generale sunt integrate distinct. |
| 5 | Parțial | `InventoryFilterPanel` gestionează Stoc, Vânzări, Mașini, Loturi și Cheltuieli, cu grupuri pliabile, opțiuni multiple, dependențe, previzualizarea numărului, filtre active, resetare temporară și limite de preț. Unele criterii rămân câmpuri de text, iar sortarea și perioadele nu au aceeași acoperire în toate listele. |

## R18 — Setări și administrare

| # | Stare | Implementare și limite |
|---|---|---|
| 1. Bază de date | Parțial | `portableBackup`, `backupFiles`, `restoreBackup`, `snapshot`, `BackupSettings` și `automaticBackup`: ZIP portabil importabil local, fotografii cu referințe partajate, manifest SHA-256, parolă opțională AES-GCM/PBKDF2, validarea căilor și dimensiunilor declarate, previzualizare, spațiu, confirmare, backup înainte de înlocuire și jurnal pentru rollback. Backupul automat rulează în prim-plan, cu oră, condiție Wi-Fi și retenție numai pentru copiile automate interne. Citirea și criptarea ZIP folosesc memorie cu plafon, nu streaming. Anularea nu poate întrerupe secțiunea sincronă de criptare sau tranzacția finală. Transferul real între telefoane și arhivele mari necesită testare nativă. |
| 2. Categorii | Parțial | `AdminCategories` și `categoryAdmin`: arbore, căutare, ID stabil, creare, redenumire, ordine, arhivare protejată, previzualizare și mutare atomică pentru piese generale. Conversia între formulare incompatibile și reorganizarea subcategoriilor între părinți nu sunt implementate. |
| 3. Date memorate | Parțial | `AdminSettings`: afișare, căutare și creare în listele memorate. Corectarea și unirea valorilor cu propagare și impact complet nu sunt implementate. |
| 4. Locații | Parțial | `AdminInventoryPanels` și `adminInventory`: destinație structurată, listă și număr afectate, confirmare și mutare atomică a stocului disponibil, inclusiv componente. Administrarea numelor de Raft/Coloană/Nivel și preferințele implicite pentru piese noi rămân deschise. |
| 5. QR | Implementat cu limite | `AdminInventoryPanels` și `adminInventory`: căutare, scanare, fără QR, duplicate, legături, atribuire explicită, sesiuni fără scanări repetate și raport păstrat. QR-urile legacy sunt recunoscute. Un inventar în curs rămâne în memorie până la închiderea confirmată a sesiunii. |
| 6. Formulare | Implementat pentru tipurile suportate | `AdminForms`, `DynamicFields`, `formSchema`, `AddPartScreen`, `PartDetailsScreen`, `partSearch`: text, număr, bifă, selectare simplă și multiplă, ID, versiune, ordine, obligatoriu, previzualizare, memorare text și arhivare. Valorile rămân în piesă, căutare, export și backup. Editorul nu rescrie logica din ansambluri și nu configurează inventar fizic de accesorii nou. |
| 7. Financiar | Parțial | Se pot administra denumiri de cheltuieli și se păstrează cursurile tranzacțiilor. Moneda principală EUR configurabilă, cursurile implicite și configurarea afișării rapoartelor rămân deschise. |
| 8. Contacte | Parțial | Listă căutabilă, clienți și furnizori deduși din tranzacții, creare, editare, număr tranzacții și arhivare locală. Nu există unire confirmată cu remaparea referințelor la contacte. |
| 9. Import/export | Implementat cu limite | `csv`, `xlsx`, `importStock`, `StockImport`: export CSV și Excel pentru stoc, vânzări și rapoarte, selecție prin căutare, protecție la formule, mapare CSV pentru stoc, previzualizare, erori, verificare duplicate și scriere serializată. Importul tabelar este CSV și vizează piese generale. Restaurarea completă rămâne fluxul ZIP. |
| 10. Securitate | Implementat, necesită test nativ | `AppLock`, `appLock`, Expo SecureStore și LocalAuthentication: PIN derivat din hash cu salt, biometrie opțională, fallback PIN, temporizare de inactivitate, limitare încercări și cod de recuperare. Copiile exclud secretul. Android și iOS au nevoie de verificare cu permisiuni, biometrie și ciclul real de suspendare/reluare. |
| 11. Stocare | Implementat pentru fișierele gestionate | `AdminSettings` verifică spațiul, fotografiile și backupurile, inventarul serializat, referințele lipsă și fotografiile potențial neutilizate. Curățarea confirmată șterge numai exporturile temporare afișate. |
| 12. Despre | Parțial | Versiunea, build-ul când este expus de runtime și exportul de diagnostic cu confirmare sunt disponibile. Data exactă a ultimei actualizări nu este disponibilă în acest mediu. |

### Sincronizare și servicii externe

Arhiva separă versiunea, datele, configurările nesensibile și referințele fotografiilor. Persistența locală serializează modificările prin `storage/snapshot.js`; un transport viitor trebuie să păstreze ID-urile entităților și să aplice modificările validate prin același flux. Backendul, autentificarea, jurnalul de tombstones, conflict resolution și transferul incremental al fotografiilor nu sunt disponibile. Sincronizarea nu este activă. PieseAuto.ro nu a fost integrat.

### Verificare pe telefon

Rămân de verificat tastatura numerică și scanarea/citirea QR native, selectorul de fișiere și distribuirea, backupul între două dispozitive, arhivele mari, disponibilitatea spațiului, programarea la revenirea din fundal și PIN/biometrie. Nu s-a testat pe un telefon fizic.

### Rezultate automate și vizuale

- `npm test`: 112 din 112 teste trecute, 7 teste R16–R18 adăugate în `tests/r16-r18.test.mjs`, cu testele de ecran existente actualizate după modificările aprobate.
- Chromium la 320 și 390 px: afișare rezultate Home și resetare, flux QR, selector cu patru locații, grila cu șase PNG-uri Hayon, cardurile de locație și proveniență și intrarea în formularul de cheltuieli. Testul folosește un adaptor web cu module native simulate.
- Expo `export --platform android` și `export --platform ios`: export JavaScript cu resurse locale reușit. Aceste comenzi nu construiesc APK sau IPA.
