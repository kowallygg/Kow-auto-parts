# KOW Auto Parts — R21 — Corecție prioritară Motor și anexe

## 1. Cerința utilizatorului

În build-ul R20 instalat pe telefon, din AddPartScreen, apăsarea categoriei principale „Motor și anexe” afișează numai secțiunea „Adaugă subcategorie nouă”, fără subcategoriile prestabilite.
În Stoc, după accesarea aceleiași categorii, lipsesc de asemenea subcategoriile. Utilizatorul a confirmat că build-ul a fost făcut din branch-ul corect; nu se rezolvă printr-o nouă arhivă de pictograme, reinstalare sau golirea datelor.

**Prioritate absolută:** corectează catalogul înainte de alte modificări R21.

## 2. Baza auditată și diagnostic

- Repository: `kowallygg/Kow-auto-parts`.
- Branch auditat: `codex/plan-modificari`.
- Commit R20 verificat: `8fcebd593347457757dbd6857e0dc157b438d656`.
- `config/engineCatalog.js` conține deja arborele complet (2 intrări, 7 subcategorii motor, 7 grupe anexe, 63 tipuri anexe).
- `domain/categoryAdmin.js`, funcția `categoryTree`, avea subcategorii predefinite doar pentru `caroserie`. Motor și toate nivelurile sale lipseau din acest registru.
- `AddPartScreen.js` concatena categoriile memorate din `@kow_catalog_categories` fără a rezolva identitățile istorice. `App.js` unea categoriile din stoc și administrare numai după ID. Un ID vechi sau duplicat, cu aceeași etichetă vizibilă, nu trecea condiția strictă `category === 'motor'`, ajungând în formularul generic. În lipsa datelor, acesta afișa exact simptomul descris.
- Un override vechi putea ascunde categoria canonică, lăsând doar categoria duplicată.
- Reproducerea a fost făcută pe cod, cu o categorie memorată și un ID de test `custom:motor si anexe` / un override legacy. Cauza exactă de pe telefon trebuie încă validată prin test de upgrade, deoarece nu am avut acces la inventarul local al utilizatorului.

## 3. Rezultatul vizual și funcțional obligatoriu

Prima apăsare pe Motor și anexe, indiferent dacă există piese în stoc sau nu, deschide două butoane mari, cu pictogramele R20 deja aprobate:

```text
Motor și anexe
├── Motor
│   ├── Motor complet
│   ├── Motor gol
│   ├── Bloc motor și anexe
│   ├── Chiulasă și anexe
│   ├── Baie ulei și anexe
│   ├── Capac culbutori și anexe
│   └── Distribuție și anexe
└── Anexe motor
    ├── Injecție                         (7)
    ├── Admisie și evacuare              (16)
    ├── Electrică și vacuum              (13)
    ├── Răcire și ungere                 (15)
    ├── Fulii, role și întinzătoare      (4)
    ├── Suporți și anexe                 (3)
    └── Alte anexe motor                 (5)
```

Toate cele 70 de subcategorii finale trebuie păstrate cu ID-urile, schemele, funcțiile și asset-urile R20. Subcategoriile personalizate păstrate anterior rămân suplimentare, nu înlocuiesc nodurile implicite.

- AddPartScreen: intrare dintr-o singură apăsare; în continuare intrarea în formularul piesei selectate, salvare și întoarcere la nivelul corect.
- Stoc și Categorii: același arbore, chiar și când cantitatea este zero. Selectarea unei frunze filtrează doar piesele acelei subcategorii; gruparea pe ramuri trebuie să includă descendenții. Căutarea rămâne în scope-ul ales.
- Setări → Administrare categorii: afișează arborele întreg, permite navigarea pe niveluri și adăugarea de subcategorii personalizate.
- Setări → Configurare formulare: permite alegerea unei frunze Motor/Anexe pentru rubrici și bife dinamice.

## 4. Corecția pregătită (cod efectiv, nu doar plan)

Aplică patch-ul `R21_CORECTII_MOTOR.patch` atașat separat sau copiază blocul diff din anexa prezentului document într-un fișier. NU rescrie modulele din R20.

| Fișier | Modificare |
|---|---|
| `domain/categoryAdmin.js` | Integrează arborele R20 în registrul general; rezolvă aliasurile confirmate ale categoriei motor; unifică lista principală; protejează nodurile R20 de arhivarea accidentală; migrează doar metadatele categoriei și scopul rubricilor; importă aditiv subcategoriile personale istorice. |
| `AddPartScreen.js` | Normalizează ID-ul categoriei la deschidere, reutilizarea ultimei piese și la selectarea categoriei; elimină duplicatele motor; transmite override-urile la EngineCatalog. |
| `App.js` | Încarcă și normalizează inventarul și setările existente înaintea sincronizării; copiază aditiv subcategoriile motor din cheile istorice; folosește aceeași listă de categorii în Stoc și Categorii; transmite override-urile. |
| `components/EngineCatalog.js` | Folosește arborele comun și păstrează navigarea pe niveluri, fără dependența de `.at(-1)` în această componentă. |
| `components/AdminCategories.js` | Navigare imbricată în arbore, editare distinctă și protecție pentru nodurile implicite Motor. |
| `components/AdminForms.js`, `components/AdminSettings.js` | Alegerea subcategoriilor motor pe niveluri în configurarea rubricilor dinamice. |
| `tests/r21.test.mjs`, `tests/screens.test.cjs` | Teste de regresie pentru upgrade, categorie duplicată, stoc, migrare și administrare. |

### Invariante și compatibilitate

ID-ul canonic al categoriei principale este `motor`. Nu se creează o a doua categorie motor. Nu se ghicesc aliasuri după denumirea unei piese. Aliasurile se mapează doar când ID-ul sau numele complet al categoriei confirmă identitatea (de exemplu `custom:motor si anexe`, `motor_si_anexe`, sau un ID administrativ cu numele „Motor și anexe”). Categoria personalizată „Motor electric” NU se mută în categoria motor.

Păstrează ID-ul fiecărei piese/subcategorii, QR, cantități, prețuri, fotografii, poziții, locație, proveniență și legăturile de ansamblu. Nu se descompun motoarele existente. Nu se șterg și nu se recreează anunțuri sau rubrici.

Migrarea este idempotentă: după prima pornire, a doua pornire nu dublează nimic. Inclusiv la importul unui backup R20. Cheile istorice ale listelor personalizate rămân intacte; se copiază numai ID-uri noi și confirmate în registrul admin. Dacă există chei istorice suplimentare pentru aliasuri care nu mai au nicio referință, inspectează-le înainte de a decide orice migrare. Nu inventa un tip de subcategorie pentru piesele vechi necunoscute; acestea rămân accesibile în lista întregii categorii.

Decizie de siguranță: nodurile implicite Motor rămân disponibile chiar dacă un override vechi le marcase arhivate. Ordinea categoriilor implicite este comună în Adaugă piesă și Stoc; cele personalizate apar suplimentar. Pictogramele, formularele R20, culorile și structura celorlalte categorii nu se refac.

## 5. Instrucțiuni Codex

1. Intră în repository și actualizează branch-ul `codex/plan-modificari` (nu `main`). Confirmă HEAD și verifică dacă au fost făcute modificări între timp. Nu suprascrie alte modificări.
2. Verifică dacă patch-ul este deja aplicat. Dacă nu:
   ```bash
   git apply --check R21_CORECTII_MOTOR.patch
   git apply R21_CORECTII_MOTOR.patch
   ```
   Dacă HEAD a evoluat, adaptează hunk-urile manual, păstrând intenția și testele; nu forța aplicarea peste modificări recente.
3. Verifică suplimentar `App.js` → rutarea Home/Categorii/Stock, `AddPartScreen.js`, `EngineCatalog.js`, `categoryTree` și datele de upgrade. Nu conecta catalogul la vechiul formular generic din `main/caroserieexterior`.
4. Instalează dependențele proiectului conform configurației sale și rulează `npm test` în repository complet. Repară eventualele regresii, inclusiv testele de ecran nou adăugate.
5. În testele de upgrade, folosește fixture-uri vechi cu și fără piese, nu doar AsyncStorage gol. Verifică date cu snapshot SQLite plus chei vechi AsyncStorage, precum și restore din backup. Dacă problema persistă pe dispozitiv după această corecție, examinează local numai lista de ID-uri și etichete de categorii; nu trimite datele private ale inventarului sau fotografii.
6. Prezintă rezultatele și commit-ul de pe branch-ul de lucru. Build-ul se lansează numai la indicația utilizatorului. Nu reseta stocul sau configurația telefonului ca soluție.

## 6. Checklist de acceptare înainte de build

- [ ] Instalare nouă cu stoc gol: AddPart → Motor și anexe afișează imediat cele 2 butoane.
- [ ] Upgrade R20 cu alias și memorie veche: există un singur buton Motor și anexe, funcțional la prima apăsare.
- [ ] Motor → toate cele 7 formulare.
- [ ] Anexe motor → cele 7 grupe și toate cele 63 de tipuri; selectează inclusiv Pompă tandem și Turbosuflantă.
- [ ] Înapoi din fiecare nivel, apoi reintrare; deschidere și salvare formular.
- [ ] Stoc → Categorii în stoc → Motor și anexe → Anexe motor → Injecție → Pompă tandem; apar strict piesele din subcategorie.
- [ ] Home → Categorii → Motor și anexe → Motor → Distribuție și anexe.
- [ ] Setări → Administrare categorii → Motor și anexe, navigare pe toate nivelurile.
- [ ] Setări → Configurare formulare → Motor și anexe → Anexe motor → Injecție → Pompă tandem: adaugă o rubrică și confirmă că apare numai în formularul corect.
- [ ] Subcategorii personalizate vechi: se păstrează cu aceleași ID-uri. Stocul cu QR existent se poate căuta și edita.
- [ ] Restaurare backup și repornirea de două ori nu dublează piesele/categoriile; starea ansamblurilor și istoricul rămân intacte.
- [ ] Caroserie și exterior: categorii, formulare, stoc, navigare și ansambluri neschimbate.
- [ ] `npm test` complet fără regresii în repository complet; verificare reală pe telefon după build.

## 7. Validarea efectuată înainte de predare

- Patch construit pe conținutul exact verificat al fișierelor R20; `git apply --check` și aplicare pe o copie curată: reușite.
- 6 teste de logică R21: trecute, inclusiv migrare, păstrarea QR și importul aditiv al subcategoriilor.
- În total 38 de teste trecute la rularea selectivă a suitelor inventory, R7, R12, R13, R14 și R21 (fără dependențe externe).
- Trei teste suplimentare de ecran React sunt pregătite, dar nu au fost executate aici: copia de audit nu are dependințele React/Babel/fflate și toate asset-urile originale. O încercare de rulare mai largă a suitelor a întâlnit aceste lipsuri de mediu, nu se declară testele complete trecute. Codex trebuie să ruleze întreaga suită în repo complet.
- Nu s-a făcut commit/push în repository și nu s-a lansat build. Patch-ul este propunerea de modificare efectivă pe care Codex trebuie să o integreze și valideze în branch.

## Anexă — patch complet

Același conținut ca în patch-ul separat. Este inclus aici pentru ca documentul MD să poată fi trimis singur către Codex.

```diff
diff --git a/AddPartScreen.js b/AddPartScreen.js
index 2a45f9f..c862e66 100644
--- a/AddPartScreen.js
+++ b/AddPartScreen.js
@@ -1,6 +1,6 @@
 import EngineCatalog from './components/EngineCatalog';
 import { engineSchema, engineSlots, engineRoots, coreSlots } from './config/engineForms';
-import { categoryTree } from './domain/categoryAdmin';
+import { canonicalCategoryId, mainCategoryRows } from './domain/categoryAdmin';
 import DynamicFields from './components/DynamicFields';
 import { fieldsFor, validateCustomFields } from './domain/formSchema';
 import { hayonSchema, hayonTypes } from './config/hayon';
@@ -143,7 +143,8 @@ export default function AddPartScreen({
   const optionalQr = isAssemblyChild || !!existingPart?.assemblyParentId;
   const isRestock = mode === 'restock';
   const isDraft = mode === 'draft-edit';
-  const [category, setCategory] = useState(existingPart?.category || seed?.category || '');
+  const initialCategory = canonicalCategoryId(existingPart?.category || seed?.category || '', existingPart?.categoryName || seed?.categoryName, categoryOverrides);
+  const [category, setCategory] = useState(initialCategory);
   const [categories, setCategories] = useState([]);
   const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
   const [newCategory, setNewCategory] = useState('');
@@ -154,9 +155,10 @@ export default function AddPartScreen({
   };
   const historicalUnits = (isEdit || isAssemblyChild) ? existingPart?.units : undefined;
   useEffect(() => { readCatalog('categories').then(setCategories).catch(() => {}); }, []);
-  const mainCategories = [...categoryTree(categoryOverrides), ...categories.map(({ value }) => ({ id: 'custom:' + fold(value), label: value }))];
+  const mainCategories = mainCategoryRows(categoryOverrides, categories, stockParts);
   const categoryLabel = newCategory.trim();
   const canAddCategory = !savingCategory && !!categoryLabel &&
+    canonicalCategoryId('custom:' + fold(categoryLabel), categoryLabel, categoryOverrides) !== 'motor' &&
     !mainCategories.some(item => fold(item.label) === fold(categoryLabel));
   const addCategory = async () => {
     if (!canAddCategory) return;
@@ -176,7 +178,7 @@ export default function AddPartScreen({
   const hayonSlot = existingPart?.hayonSlot;
   const [hayonBodies, setHayonBodies] = useState(() => existingPart?.hayonType
     ? { [existingPart.hayonType]: editableBodywork(existingPart) } : {});
-  const [page, setPage] = useState(() => (existingPart?.category || seed?.category) === 'motor' && engineSchema(existingPart?.subcategory || seed?.subcategory?.id) ? 'special' : existingPart?.subcategory === 'portbagaj' && existingPart.hayonType
+  const [page, setPage] = useState(() => initialCategory === 'motor' && engineSchema(existingPart?.subcategory || seed?.subcategory?.id) ? 'special' : existingPart?.subcategory === 'portbagaj' && existingPart.hayonType
     ? 'special' : seed?.category === 'caroserie' &&
     (seed.subcategory?.id === 'bara_fata' || bodyworkSchemas[seed.subcategory?.id]) ? 'special' : 'general');
   const engineBack = useRef(null);
@@ -339,7 +341,7 @@ export default function AddPartScreen({
     manualPartName.current = Boolean(next.partName);
     automatic.current = {};
     manual.current.clear();
-    setForm(next); setPhotos([]); setQrValidated(false); setCategory(lastPart.category || '');
+    setForm(next); setPhotos([]); setQrValidated(false); setCategory(canonicalCategoryId(lastPart.category || '', lastPart.categoryName, categoryOverrides));
     if (lastPart.hayonType) {
       const copyComponents = (items = []) => items.map(({ components, ...item }) => ({
         ...item, id: identity(), photos: [], ...(components ? { components: copyComponents(components) } : {}),
@@ -828,7 +830,7 @@ export default function AddPartScreen({
       </PageScroll>
     </>;
   }
-  if (page === 'subcategories' && category === 'motor') return <EngineCatalog onSelect={selectSubcategory} onBack={closeSubpage} selectedId={selectedSubcategory?.id} registerBack={handler => { engineBack.current = handler; return () => { engineBack.current = null; }; }} />;
+  if (page === 'subcategories' && category === 'motor') return <EngineCatalog overrides={categoryOverrides} onSelect={selectSubcategory} onBack={closeSubpage} selectedId={selectedSubcategory?.id} registerBack={handler => { engineBack.current = handler; return () => { engineBack.current = null; }; }} />;
 
   if (page === 'subcategories') {
     return <CaroserieExterior overrides={categoryOverrides}
@@ -991,10 +993,11 @@ export default function AddPartScreen({
             {mainCategories.map(item => (
               <CategoryTile key={item.id} art={item.id} label={item.label} selected={category === item.id}
                 onPress={() => {
-                  if (item.id === category) { setPage('subcategories'); return; }
-                  setCategory(item.id);
+                  const id = canonicalCategoryId(item.id, item.label, categoryOverrides);
+                  if (id === category) { setPage('subcategories'); return; }
+                  setCategory(id);
                   setSelectedSubcategory(null);
-                  if (['caroserie', 'motor'].includes(item.id)) setPage('subcategories');
+                  if (['caroserie', 'motor'].includes(id)) setPage('subcategories');
                 }} />
             ))}
           </View>
diff --git a/App.js b/App.js
index 5deeea4..b439e2b 100644
--- a/App.js
+++ b/App.js
@@ -1,7 +1,7 @@
 import EngineCatalog from './components/EngineCatalog';
 import { engineScopeMatches } from './config/engineCatalog';
 import { dueAutomaticBackup } from './services/automaticBackup';
-import { categoryTree } from './domain/categoryAdmin';
+import { legacyEngineCategoryIds, mainCategoryRows, mergeLegacyEngineSubcategories, migrateEngineCategories, migrateEngineFieldScopes } from './domain/categoryAdmin';
 import { useDeviceLock, LockScreen } from './components/AppLock';
 import AdminSettings from './components/AdminSettings';
 import { collectPortableSettings } from './services/backupFiles';
@@ -177,10 +177,22 @@ export default function App() {
       const [parsedLots, parsedDonorCars, parsedExpenses, forms, contacts, sessions, categories, backup] = await Promise.all([ readArray(STORAGE_KEYS.lots), readArray(STORAGE_KEYS.donorCars), readArray(STORAGE_KEYS.expenses),
         ...Object.values(adminKeys).map(readArray),
       ]);
-      setAdmin({ forms, contacts, sessions, categories, backup });
+      const rememberedCategories = await readArray('@kow_catalog_categories').catch(() => []);
+      const legacyIds = legacyEngineCategoryIds(categories, [...snapshot.stock, ...snapshot.drafts, snapshot.lastPart], rememberedCategories);
+      const legacySubcategories = await Promise.all(legacyIds.map(id =>
+        readArray('@kow_caroserie_subcategorii_' + id).catch(error => {
+          console.log('Subcategorii motor istorice: ', error.message);
+          return [];
+        })));
+      const nextCategories = mergeLegacyEngineSubcategories(categories, legacySubcategories);
+      const normalized = migrateEngineCategories(snapshot, nextCategories);
+      const nextForms = migrateEngineFieldScopes(forms, nextCategories);
+      if (nextCategories !== categories) await saveArray(adminKeys.categories, nextCategories);
+      if (nextForms !== forms) await saveArray(adminKeys.forms, nextForms);
+      setAdmin({ forms: nextForms, contacts, sessions, categories: nextCategories, backup });
       const photoMap = new Map();
       const [nextSnapshot, nextLots, nextCars] = await Promise.all([
-        persistLegacyPhotos(snapshot, photoMap), persistLegacyPhotos(parsedLots, photoMap), persistLegacyPhotos(parsedDonorCars, photoMap),
+        persistLegacyPhotos(normalized, photoMap), persistLegacyPhotos(parsedLots, photoMap), persistLegacyPhotos(parsedDonorCars, photoMap),
       ]);
       const swept = archiveDue(nextSnapshot);
       if (swept !== snapshot) await inventory.update(() => swept);
@@ -477,9 +489,7 @@ export default function App() {
     setCurrentScreen('stock-filtered');
   };
   const categoryGrid = onOpen => {
-    const categories = [...new Map([...stockParts.filter(item => item.category).map(item =>
-      [item.category, { id: item.category, label: item.categoryName || item.category }]),
-      ...categoryTree(admin.categories).map(item => [item.id, item])]).values()];
+    const categories = mainCategoryRows(admin.categories, [], stockParts);
     return <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
       {categories.map(item => <CategoryTile key={item.id} label={item.label} art={item.id}
         count={stockSummary(active.filter(part => part.category === item.id)).quantity}
@@ -594,7 +604,7 @@ export default function App() {
     const scopedParts = catalogStock.filter(part => (!category || part.category === category.id) &&
       (!subcategory || (category?.id === 'motor' && engineScopeMatches(part, subcategory)) || part.subcategory === subcategory.id || subcategory.id === 'trim' && trimSubcategory({ id: part.subcategory, name: part.subcategoryName })));
     const grid = screen === 'stock' ? categoryGrid(item => { setStockCategory(item); setCurrentScreen('stock-category'); })
-      : category?.id === 'motor' && (!subcategory || subcategory.children) ? <EngineCatalog embedded node={subcategory}
+      : category?.id === 'motor' && (!subcategory || subcategory.children) ? <EngineCatalog overrides={admin.categories} embedded node={subcategory}
         onSelect={item => {
           setStockScope({ category, subcategory: item, previous: stockScope?.category?.id === category.id && screen === 'stock-filtered' ? stockScope : null });
           setCurrentScreen('stock-filtered');
diff --git a/components/AdminCategories.js b/components/AdminCategories.js
index 8cbd0a7..918859b 100644
--- a/components/AdminCategories.js
+++ b/components/AdminCategories.js
@@ -3,12 +3,13 @@ import { Alert } from 'react-native';
 import { Button, Text } from './Chrome';
 import { FinanceCard } from './FinanceCards';
 import SmartInput from './SmartInput';
-import { categoryTree, moveGenericCategory } from '../domain/categoryAdmin';
+import { categoryTree, isEngineBuiltIn, moveGenericCategory } from '../domain/categoryAdmin';
 import { fold, identity } from '../domain/inventory';
 
 export default function AdminCategories({ stock, historical, overrides, save, mutate }) {
   const [query, setQuery] = useState('');
-  const [parent, setParent] = useState(null);
+  const [path, setPath] = useState([]);
+  const parent = path[path.length - 1] || null;
   const [draft, setDraft] = useState(null);
   const [move, setMove] = useState(null);
   const categories = categoryTree(overrides);
@@ -18,8 +19,8 @@ export default function AdminCategories({ stock, historical, overrides, save, mu
     if (!name || rows.some(row => row.id !== draft.id && fold(row.name) === fold(name))) {
       Alert.alert('Denumire invalidă', 'Introdu o denumire unică în această categorie.'); return;
     }
-    if (archive && (historical.some(part => draft.parent ? part.subcategory === draft.id : part.category === draft.id) ||
-        !draft.parent && categoryTree(overrides, draft.id).length > 0)) {
+    if (archive && (isEngineBuiltIn(draft.id) || historical.some(part => draft.parent ? part.subcategory === draft.id : part.category === draft.id) ||
+        categoryTree(overrides, draft.id).length > 0)) {
       Alert.alert('Categorie utilizată', 'Mută piesele compatibile și verifică subcategoriile înainte de arhivare.');
       return;
     }
@@ -29,21 +30,31 @@ export default function AdminCategories({ stock, historical, overrides, save, mu
   const movable = move && stock.filter(part => part.category === move.source && !part.subcategory && Number(part.quantity ?? 1) > 0);
   return <FinanceCard>
     <SmartInput label="Caută în arbore" value={query} onChangeText={setQuery} />
-    {parent && <Button title="Categorii principale" onPress={() => setParent(null)} />}
-    {rows.filter(row => fold(row.name).includes(fold(query))).map(row => <React.Fragment key={row.id}>
-      <Button title={row.name} onPress={() => parent ? setDraft({ ...row }) : setParent(row.id)} />
-      {!parent && <Button title={`Editează ${row.name}`} onPress={() => setDraft({ ...row, parent: null })} />}
-    </React.Fragment>)}
+    {parent && <Button title={path.length === 1 ? "Categorii principale" : "Nivelul anterior"} onPress={() => { setPath(current => current.slice(0, -1)); setDraft(null); setQuery(''); }} />}
+    {rows.filter(row => fold(row.name).includes(fold(query))).map(row => {
+      const hasChildren = !parent || !!row.children || categoryTree(overrides, row.id).length > 0;
+      const edit = () => {
+        const { children, ...fields } = row;
+        setDraft({ ...fields, parent });
+      };
+      return <React.Fragment key={row.id}>
+        <Button title={row.name} onPress={() => {
+          if (!hasChildren) { edit(); return; }
+          setPath(current => [...current, row.id]); setDraft(null); setQuery('');
+        }} />
+        {hasChildren && <Button title={`Editează ${row.name}`} onPress={edit} />}
+      </React.Fragment>;
+    })}
     <Button title={parent ? 'Adaugă subcategorie' : 'Adaugă categorie'} onPress={() =>
       setDraft({ id: parent ? 'custom_' + identity() : 'custom:' + identity(), parent, name: '', order: 0 })} />
     {draft && <>
-      <SmartInput label="Denumire" value={draft.name} onChangeText={name => setDraft({ ...draft, name })} />
+      {draft.id === 'motor' ? <Text>{draft.name}</Text> : <SmartInput label="Denumire" value={draft.name} onChangeText={name => setDraft({ ...draft, name })} />}
       <SmartInput label="Ordine" keyboardType="number-pad" value={String(draft.order || 0)}
         onChangeText={order => setDraft({ ...draft, order: Number(order) || 0 })} />
       <Button title="Salvează categoria" onPress={() => saveDraft()} />
-      <Button title="Arhivează categoria" onPress={() => Alert.alert('Arhivezi categoria?', draft.name, [
+      {!isEngineBuiltIn(draft.id) && <Button title="Arhivează categoria" onPress={() => Alert.alert('Arhivezi categoria?', draft.name, [
         { text: 'Renunță', style: 'cancel' }, { text: 'Arhivează', onPress: () => saveDraft(true) },
-      ])} />
+      ])} />}
     </>}
     {!parent && <Button title="Mută piese generale" onPress={() => setMove({})} />}
     {move && <>
diff --git a/components/AdminForms.js b/components/AdminForms.js
index 64c8a4a..9963946 100644
--- a/components/AdminForms.js
+++ b/components/AdminForms.js
@@ -4,14 +4,16 @@ import SmartInput from './SmartInput';
 import { Button, Text } from './Chrome';
 import { FormCheckbox } from './SpecialFormFields';
 import { FinanceCard } from './FinanceCards';
-import { categoryRegistry, bodyworkSubcategories } from '../config/categories';
+import { categoryTree, engineCatalogTree } from '../domain/categoryAdmin';
 import { fieldTypes } from '../domain/formSchema';
 import { identity } from '../domain/inventory';
 import DynamicFields from './DynamicFields';
 
-export default function AdminForms({ schema, onSave }) {
+export default function AdminForms({ schema, onSave, overrides = [] }) {
   const [draft, setDraft] = useState(null);
   const [example, setExample] = useState({});
+  const [enginePath, setEnginePath] = useState([]);
+  const engineNodes = engineCatalogTree(overrides, enginePath[enginePath.length - 1] || 'motor');
   const change = patch => setDraft(current => ({ ...current, ...patch }));
   const save = async () => {
     const label = draft.label?.trim();
@@ -30,22 +32,28 @@ export default function AdminForms({ schema, onSave }) {
   return <FinanceCard>
     {schema.map((field, index) => <React.Fragment key={field.id}>
       <Button title={field.label + (field.archived ? ' · arhivată' : '')}
-        onPress={() => setDraft({ ...field, optionsText: field.options.join('\n') })} />
+        onPress={() => { setEnginePath([]); setDraft({ ...field, optionsText: field.options.join('\n') }); }} />
       {index > 0 && <Button title={`Mută mai sus · ${field.label}`} onPress={() => {
         const updated = [...schema];
         [updated[index - 1], updated[index]] = [updated[index], updated[index - 1]];
         onSave(updated).catch(error => Alert.alert('Eroare', error.message));
       }} />}
     </React.Fragment>)}
-    <Button title="Adaugă rubrică sau bifă" onPress={() => setDraft({ id: identity(), category: 'caroserie', type: 'text' })} />
+    <Button title="Adaugă rubrică sau bifă" onPress={() => { setEnginePath([]); setDraft({ id: identity(), category: 'caroserie', type: 'text' }); }} />
     {draft && <>
       <SmartInput label="Denumire rubrică" value={draft.label || ''} onChangeText={label => change({ label })} />
       <Text>Categorie · {draft.category}</Text>
-      {categoryRegistry.map(row => <Button key={row.id} title={row.label} onPress={() => change({ category: row.id, subcategory: '' })} />)}
-      {draft.category === 'caroserie' && <>
+      {categoryTree(overrides).map(row => <Button key={row.id} title={row.label} onPress={() => { setEnginePath([]); change({ category: row.id, subcategory: '' }); }} />)}
+      {draft.category === 'motor' ? <>
+        <Text>Subcategorie · {draft.subcategory || 'Toate'}</Text>
+        <Button title="Toate subcategoriile" onPress={() => { setEnginePath([]); change({ subcategory: '' }); }} />
+        {!!enginePath.length && <Button title="Nivelul anterior" onPress={() => setEnginePath(current => current.slice(0, -1))} />}
+        {engineNodes.map(row => <Button key={row.id} title={row.name} onPress={() => row.children
+          ? setEnginePath(current => [...current, row.id]) : change({ subcategory: row.id })} />)}
+      </> : draft.category === 'caroserie' && <>
         <Text>Subcategorie · {draft.subcategory || 'Toate'}</Text>
         <Button title="Toate subcategoriile" onPress={() => change({ subcategory: '' })} />
-        {bodyworkSubcategories.map(row => <Button key={row.id} title={row.name} onPress={() => change({ subcategory: row.id })} />)}
+        {categoryTree(overrides, 'caroserie').map(row => <Button key={row.id} title={row.name} onPress={() => change({ subcategory: row.id })} />)}
       </>}
       <Text>Tip · {draft.type}</Text>
       {!draft.version && fieldTypes.map(type => <Button key={type} title={type} onPress={() => change({ type })} />)}
diff --git a/components/AdminSettings.js b/components/AdminSettings.js
index 1ee92cf..f875a09 100644
--- a/components/AdminSettings.js
+++ b/components/AdminSettings.js
@@ -191,7 +191,7 @@ export default function AdminSettings({ stock, historical, cars, lots, sales, ex
       {page === 'locations' && <AdminLocations stock={stock} cars={cars} mutate={mutate} />}
       {page === 'qr' && <AdminQr stock={stock} mutate={mutate} openPart={openPart} sessions={config.sessions}
         saveSessions={value => setConfig('sessions', value)} />}
-      {page === 'forms' && <AdminForms schema={config.forms} onSave={value => setConfig('forms', value)} />}
+      {page === 'forms' && <AdminForms schema={config.forms} overrides={config.categories} onSave={value => setConfig('forms', value)} />}
       {page === 'finance' && <CatalogPage financial readSnapshot={readSnapshot} storage={storage} />}
       {page === 'contacts' && <Contacts sales={sales} expenses={expenses} contacts={config.contacts} save={value => setConfig('contacts', value)} />}
       {page === 'transfer' && <><FinanceCard>
diff --git a/components/EngineCatalog.js b/components/EngineCatalog.js
index 302c2c4..3684046 100644
--- a/components/EngineCatalog.js
+++ b/components/EngineCatalog.js
@@ -3,12 +3,14 @@ import { View } from './Chrome';
 import CategoryTile from './CategoryTile';
 import PageScroll from './PageScroll';
 import AppHeader from './AppHeader';
-import { enginePathTo, engineTree } from '../config/engineCatalog';
+import { enginePathTo } from '../config/engineCatalog';
+import { engineCatalogTree } from '../domain/categoryAdmin';
 import { partAssets } from '../config/partAssets';
 
-export default function EngineCatalog({ onSelect, onBack, embedded = false, node, registerBack, selectedId }) {
-  const [path, setPath] = useState(() => enginePathTo(selectedId) || []);
-  const level = path.at(-1) || node;
+export default function EngineCatalog({ onSelect, onBack, embedded = false, node, registerBack, selectedId, overrides = [] }) {
+  const tree = engineCatalogTree(overrides);
+  const [path, setPath] = useState(() => enginePathTo(selectedId, tree) || []);
+  const level = path[path.length - 1] || node;
   const back = () => {
     if (!path.length) return false;
     setPath(current => current.slice(0, -1));
@@ -17,7 +19,7 @@ export default function EngineCatalog({ onSelect, onBack, embedded = false, node
 
   useEffect(() => registerBack?.(back), [registerBack, path]);
   const grid = <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', padding: 8 }}>
-    {(level?.children || engineTree).map(row => <CategoryTile key={row.id} label={row.name} art={partAssets[row.id] ? row.id : undefined} omitIcon twoColumns
+    {(level?.children || tree).map(row => <CategoryTile key={row.id} label={row.name} art={partAssets[row.id] ? row.id : undefined} omitIcon twoColumns
       onPress={() => row.children && !embedded ? setPath(current => [...current, row]) : onSelect(row)} />)}
   </View>;
   return embedded ? <>{grid}</> : <>
diff --git a/domain/categoryAdmin.js b/domain/categoryAdmin.js
index 2c2b654..fdcb8fe 100644
--- a/domain/categoryAdmin.js
+++ b/domain/categoryAdmin.js
@@ -1,15 +1,167 @@
 import { bodyworkSubcategories, categoryRegistry } from '../config/categories.js';
+import { engineTree } from '../config/engineCatalog.js';
+
+const engineId = 'motor';
+const engineLabel = 'Motor și anexe';
+const foldCategory = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
+const engineName = value => foldCategory(value).replace(/[_-]+/g, ' ').replace(/\s+/g, ' ') === 'motor si anexe';
+const engineAlias = id => foldCategory(id) === engineId || engineName(String(id ?? '').replace(/^custom:/i, ''));
+const otherBuiltIns = new Set(categoryRegistry.filter(row => row.id !== engineId).map(row => row.id));
+
+// Only confirmed aliases of the complete category name are merged. A custom
+// category with a different name (e.g. "Motor electric") keeps its own ID.
+export function canonicalCategoryId(id, name, overrides = []) {
+  if (!id || otherBuiltIns.has(id)) return id;
+  if (engineAlias(id)) return engineId;
+  const root = overrides.find(row => !row.parent && row.id === id);
+  return engineName(root?.name || root?.label || name) ? engineId : id;
+}
+
+function findEngineNode(id, nodes = engineTree) {
+  for (const row of nodes) {
+    if (row.id === id) return row;
+    const child = row.children && findEngineNode(id, row.children);
+    if (child) return child;
+  }
+  return undefined;
+}
+
+export const isEngineBuiltIn = id => id === engineId || !!findEngineNode(id);
 
 export function categoryTree(overrides = [], parent = null) {
-  const builtIn = parent == null ? categoryRegistry.map(row => ({ ...row, name: row.label, order: 0 }))
-    : parent === 'caroserie' ? bodyworkSubcategories.map(row => ({ ...row, parent, order: 0 })) : [];
+  const parentId = canonicalCategoryId(parent, undefined, overrides);
+  const engineChildren = parentId === engineId ? engineTree : findEngineNode(parentId)?.children;
+  const builtIn = parentId == null ? categoryRegistry.map(row => ({ ...row, name: row.label, order: 0 }))
+    : (parentId === 'caroserie' ? bodyworkSubcategories : engineChildren || []).map(row => ({ ...row, parent: parentId, order: 0 }));
   const original = new Map(builtIn.map(row => [row.id, row]));
-  for (const change of overrides.filter(row => (row.parent || null) === parent)) {
-    original.set(change.id, { ...original.get(change.id), ...change, label: change.name });
+  for (const change of overrides) {
+    if (canonicalCategoryId(change.parent || null, undefined, overrides) !== parentId) continue;
+    const id = parentId == null ? canonicalCategoryId(change.id, change.name, overrides) : change.id;
+    // Keep the built-in root and its structure; a legacy duplicate cannot
+    // rename, archive or replace it (or turn a built-in branch into a leaf).
+    if (id === engineId && change.id !== engineId) continue;
+    const existing = original.get(id);
+    const name = id === engineId ? engineLabel : change.name || change.label || existing?.name;
+    const merged = { ...existing, ...change, id, parent: parentId, name, label: name };
+    if (existing && isEngineBuiltIn(id)) {
+      merged.archived = false;
+      if (existing.children) merged.children = existing.children;
+    }
+    original.set(id, merged);
   }
   return [...original.values()].filter(row => !row.archived).sort((a, b) => (a.order || 0) - (b.order || 0));
 }
 
+export function mainCategoryRows(overrides = [], remembered = [], parts = []) {
+  const builtIn = categoryTree(overrides);
+  const result = new Map(builtIn.map(row => [row.id, row]));
+  const add = (id, name) => {
+    const canonical = canonicalCategoryId(id, name, overrides);
+    if (!canonical || result.has(canonical)) return;
+    result.set(canonical, { id: canonical, name, label: name });
+  };
+  for (const part of parts) add(part.category, part.categoryName || part.category);
+  for (const item of remembered) {
+    if (item.value && !builtIn.some(row => foldCategory(row.name) === foldCategory(item.value))) {
+      add('custom:' + foldCategory(item.value), item.value);
+    }
+  }
+  return [...result.values()];
+}
+
+// The same tree powers AddPart, browsing stock, and settings. The R20
+// engineTree remains the only source of predefined engine IDs and labels.
+export function engineCatalogTree(overrides = [], parent = engineId, ancestors = new Set()) {
+  if (ancestors.has(parent)) return [];
+  const seen = new Set([...ancestors, parent]);
+  return categoryTree(overrides, parent).filter(row => !seen.has(row.id)).map(row => {
+    const children = engineCatalogTree(overrides, row.id, seen);
+    return row.children || children.length ? { ...row, children } : row;
+  });
+}
+
+// Preserve all physical IDs, QR labels, prices, photos and assembly links.
+// Only change the category metadata for a positively identified engine alias.
+export function normalizePartCategory(part, overrides = []) {
+  if (!part || typeof part !== 'object') return part;
+  if (canonicalCategoryId(part.category, part.categoryName, overrides) !== engineId ||
+      part.category === engineId && part.categoryName === engineLabel) return part;
+  return { ...part, category: engineId, categoryName: engineLabel };
+}
+
+function mapChanged(rows, transform) {
+  if (!Array.isArray(rows)) return rows;
+  const next = rows.map(transform);
+  return next.some((row, i) => row !== rows[i]) ? next : rows;
+}
+
+export function migrateEngineCategories(state, overrides = []) {
+  const normalize = row => normalizePartCategory(row, overrides);
+  const record = row => {
+    if (!row || typeof row !== 'object') return row;
+    let next = normalize(row);
+    for (const key of ['part', 'originalPart']) {
+      if (row[key]) {
+        const part = normalize(row[key]);
+        if (part !== row[key]) next = { ...next, [key]: part };
+      }
+    }
+    if (Array.isArray(row.assemblyItems)) {
+      const items = mapChanged(row.assemblyItems, normalize);
+      if (items !== row.assemblyItems) next = { ...next, assemblyItems: items };
+    }
+    return next;
+  };
+  let next = state;
+  for (const key of ['stock', 'drafts', 'sales', 'archivedSales', 'archivedParts', 'trash', 'returnAudit', 'returnedDefects']) {
+    const rows = mapChanged(state[key], record);
+    if (rows !== state[key]) next = { ...next, [key]: rows };
+  }
+  const lastPart = normalize(state.lastPart);
+  if (lastPart !== state.lastPart) next = { ...next, lastPart };
+  return next;
+}
+
+// The old generic category screen stored custom children in separate
+// AsyncStorage arrays. Copy only identified engine children into the admin
+// catalog. Never remove the original arrays or overwrite an existing ID.
+export function mergeLegacyEngineSubcategories(overrides, lists) {
+  const known = new Set(overrides.map(row => row.id));
+  const added = [];
+  for (const list of lists) {
+    if (!Array.isArray(list)) continue;
+    for (const row of list) {
+      if (!row?.id || typeof row.name !== 'string' || !row.name.trim() ||
+          known.has(row.id) || isEngineBuiltIn(row.id)) continue;
+      known.add(row.id);
+      added.push({ id: row.id, name: row.name, parent: engineId, order: 0 });
+    }
+  }
+  return added.length ? [...overrides, ...added] : overrides;
+}
+
+export function legacyEngineCategoryIds(overrides, parts, remembered) {
+  const ids = new Set(['motor', 'custom:motor si anexe']);
+  for (const row of overrides) {
+    if (!row.parent && canonicalCategoryId(row.id, row.name, overrides) === engineId) ids.add(row.id);
+  }
+  for (const row of parts) {
+    if (canonicalCategoryId(row?.category, row?.categoryName, overrides) === engineId) ids.add(row.category);
+  }
+  for (const row of remembered) {
+    const id = 'custom:' + foldCategory(row.value);
+    if (canonicalCategoryId(id, row.value, overrides) === engineId) ids.add(id);
+  }
+  return [...ids];
+}
+
+export function migrateEngineFieldScopes(fields, overrides = []) {
+  return mapChanged(fields, field => {
+    const category = canonicalCategoryId(field.category, undefined, overrides);
+    return category !== field.category ? { ...field, category } : field;
+  });
+}
+
 export function moveGenericCategory(state, ids, target, overrides) {
   const wanted = new Set(ids);
   const category = categoryTree(overrides).find(row => row.id === target);
diff --git a/tests/r21.test.mjs b/tests/r21.test.mjs
new file mode 100644
index 0000000..fb08819
--- /dev/null
+++ b/tests/r21.test.mjs
@@ -0,0 +1,106 @@
+import { test } from 'node:test';
+import assert from 'node:assert/strict';
+import {
+  canonicalCategoryId, categoryTree, engineCatalogTree, mainCategoryRows,
+  migrateEngineCategories, migrateEngineFieldScopes, legacyEngineCategoryIds, mergeLegacyEngineSubcategories,
+} from '../domain/categoryAdmin.js';
+import { engineScopeMatches } from '../config/engineCatalog.js';
+
+const alias = 'custom:legacy-engine';
+const overrides = [
+  { id: alias, parent: null, name: 'Motor și anexe', order: 1 },
+  { id: 'motor', parent: null, name: 'Motor și anexe', archived: true },
+  { id: 'custom:ev', parent: null, name: 'Motor electric', order: 2 },
+];
+const oldPart = {
+  id: 'physical-1', qrCode: 'KOW-327', category: alias, categoryName: 'Motor și anexe',
+  subcategory: 'pompa_tandem', quantity: 1, price: '270 RON',
+  photos: ['file:///pump.png'], location: 'Raft 2', assemblyParentId: 'physical-0',
+  assemblySlot: 'anexa-pompa_tandem', donorCarId: 'car-1',
+};
+
+test('R21 single root: canonical, accented and memorized aliases cannot hide Motor', () => {
+  const saved = [{ value: ' MOTOR SI ANEXE ' }, { value: 'Motor și anexe' }, { value: 'Motor electric' }];
+  const root = mainCategoryRows(overrides, saved, [oldPart, { category: 'motor_si_anexe' }]);
+  assert.equal(root.filter(x => x.label === 'Motor și anexe').length, 1);
+  assert.equal(root.find(x => x.label === 'Motor și anexe').id, 'motor');
+  assert.ok(root.some(x => x.id === 'custom:ev'));
+  assert.ok(!root.some(x => x.id === alias || x.id === 'motor_si_anexe'));
+  assert.equal(canonicalCategoryId('custom:motor si anexe'), 'motor');
+  assert.equal(canonicalCategoryId('custom:ev', 'Motor electric', overrides), 'custom:ev');
+  assert.equal(canonicalCategoryId('caroserie', 'Motor și anexe', overrides), 'caroserie');
+});
+
+test('R21 complete tree is available even without stock and to the generic registry', () => {
+  assert.deepEqual(categoryTree([], 'motor').map(x => x.id), ['engine_root', 'engine_accessories']);
+  assert.deepEqual(categoryTree(overrides, alias).map(x => x.id), ['engine_root', 'engine_accessories']);
+  const [motor, accessories] = engineCatalogTree(overrides);
+  assert.equal(motor.children.length, 7);
+  assert.deepEqual(accessories.children.map(x => x.children.length), [7, 16, 13, 15, 4, 3, 5]);
+  assert.equal(categoryTree([], 'injectie').length, 7);
+  assert.equal(new Set([...motor.children, ...accessories.children.flatMap(x => x.children)].map(x => x.id)).size, 70);
+  assert.ok(engineScopeMatches(oldPart, accessories.children[0]));
+  assert.ok(!engineScopeMatches(oldPart, motor));
+  assert.ok(categoryTree([], 'caroserie').some(x => x.id === 'bara_fata'));
+});
+
+test('R21 built-in folders remain navigable; old custom subcategories retain their own IDs', () => {
+  const [motor, accessories, custom] = engineCatalogTree([...overrides,
+    { id: 'engine_root', parent: alias, name: 'Motor', archived: true, children: [] },
+    { id: 'engine_accessories', parent: 'motor', name: 'Anexe motor', archived: true },
+    { id: 'custom_old_7', parent: alias, name: 'Piesă motor specială' },
+  ]);
+  assert.equal(motor.children.length, 7);
+  assert.equal(accessories.children.length, 7);
+  assert.equal(custom.id, 'custom_old_7');
+});
+
+test('R21 migration preserves all other record fields, references and QR; repeat is a no-op', () => {
+  const unrelated = { id: 'body-1', category: 'caroserie', quantity: 2, qrCode: 'KOW-99' };
+  const expected = { ...oldPart, category: 'motor' };
+  const state = {
+    version: 1, stock: [oldPart, unrelated], drafts: [oldPart], lastPart: oldPart,
+    sales: [{ id: 'sale-1', originalPart: oldPart, assemblyItems: [oldPart], total: 250 }],
+    archivedSales: [{ originalPart: oldPart }], archivedParts: [{ part: oldPart }],
+    trash: [{ part: oldPart }], returnedDefects: [{ part: oldPart }],
+    returnAudit: [{ originalPart: oldPart }], usedQr: ['KOW-327', 'KOW-99'],
+  };
+  const next = migrateEngineCategories(state, overrides);
+  assert.deepEqual(next.stock[0], expected);
+  assert.equal(next.stock[1], unrelated);
+  assert.equal(next.usedQr, state.usedQr);
+  assert.equal(next.stock[0].photos, oldPart.photos);
+  assert.deepEqual(next.drafts[0], expected);
+  assert.deepEqual(next.lastPart, expected);
+  assert.deepEqual(next.sales[0].originalPart, expected);
+  assert.deepEqual(next.sales[0].assemblyItems[0], expected);
+  assert.equal(next.sales[0].total, 250);
+  for (const key of ['archivedParts', 'trash', 'returnedDefects']) assert.deepEqual(next[key][0].part, expected);
+  for (const key of ['archivedSales', 'returnAudit']) assert.deepEqual(next[key][0].originalPart, expected);
+  assert.equal(state.stock[0].category, alias);
+  assert.equal(migrateEngineCategories(next, overrides), next);
+});
+
+test('R21 custom field scopes follow engine aliases without changing field identity', () => {
+  const field = { id: 'custom-field', label: 'Detalii verificare', category: alias, subcategory: 'pompa_tandem' };
+  const other = { id: 'custom-other', category: 'caroserie' };
+  const next = migrateEngineFieldScopes([field, other], overrides);
+  assert.deepEqual(next[0], { ...field, category: 'motor' });
+  assert.equal(next[1], other);
+  assert.equal(migrateEngineFieldScopes(next, overrides), next);
+});
+
+test('R21 copies legacy custom subcategories without overwriting IDs or modifying the legacy list', () => {
+  const ids = legacyEngineCategoryIds(overrides, [oldPart], [{ value: 'Motor și anexe' }, { value: 'Motor electric' }]);
+  assert.ok(ids.includes(alias));
+  assert.ok(ids.includes('motor'));
+  assert.ok(!ids.includes('custom:ev'));
+  const custom = { id: 'custom_legacy_22', name: 'Anexă personalizată', icon: 'custom' };
+  const oldList = [{ id: 'engine_root', name: 'Motor' }, custom];
+  const next = mergeLegacyEngineSubcategories(overrides, [oldList, oldList]);
+  assert.equal(next.length, overrides.length + 1);
+  assert.deepEqual(next.at(-1), { id: custom.id, name: custom.name, parent: 'motor', order: 0 });
+  assert.equal(mergeLegacyEngineSubcategories(next, [oldList]), next);
+  assert.equal(engineCatalogTree(next).at(-1).id, custom.id);
+  assert.equal(oldList[1], custom);
+});
diff --git a/tests/screens.test.cjs b/tests/screens.test.cjs
index 40a5380..a440851 100644
--- a/tests/screens.test.cjs
+++ b/tests/screens.test.cjs
@@ -1539,3 +1539,75 @@ test('R19–R20 afișează pictogramele locale pentru Motor și toate anexele, f
     await act(async () => screen.unmount());
   }
 });
+
+test('R21 upgrade: AddPart opens the complete engine tree in one tap despite legacy duplicate and archived root', async () => {
+  const env = fixture();
+  env.values.set('@kow_catalog_categories', JSON.stringify([{ value: 'Motor și anexe' }, { value: 'Motor si anexe' }]));
+  env.values.set('@kow_caroserie_subcategorii_custom:motor si anexe', JSON.stringify([{ id: 'custom_pump_1', name: 'Anexă personalizată' }]));
+  env.values.set('@kow_categories_admin', JSON.stringify([
+    { id: 'custom:legacy-engine', parent: null, name: 'Motor și anexe' },
+    { id: 'motor', parent: null, name: 'Motor și anexe', archived: true },
+  ]));
+  const App = env.load('App.js').default;
+  let screen;
+  await act(async () => { screen = render(React.createElement(App)); });
+  await press(screen, 'Adaugă piesă', 'Pressable');
+  const rootTiles = screen.root.findAllByType('Pressable').filter(node => node.props.accessibilityLabel === 'Motor și anexe');
+  assert.equal(rootTiles.length, 1);
+  await press(screen, 'Motor și anexe', 'Pressable');
+  assert.ok(screen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Anexă personalizată'));
+  await press(screen, 'Anexe motor', 'Pressable');
+  await press(screen, 'Injecție', 'Pressable');
+  assert.ok(screen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Pompă tandem'));
+  await press(screen, 'Înapoi', 'Pressable');
+  await press(screen, 'Înapoi', 'Pressable');
+  await press(screen, 'Motor', 'Pressable');
+  await press(screen, 'Motor gol', 'Pressable');
+  assert.ok(screen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel === '✓ Salvează datele și continuă'));
+});
+
+test('R21 upgrade: Stock finds a legacy-engine part in its canonical leaf, without changing its QR', async () => {
+  const env = fixture();
+  env.values.set('@kow_categories_admin', JSON.stringify([{ id: 'custom:legacy-engine', parent: null, name: 'Motor și anexe' }]));
+  env.values.set('@kow_stock_parts', JSON.stringify([{
+    id: 'PUMP21', qrCode: 'KOW-671', partName: 'Pompa tandem de test', category: 'custom:legacy-engine',
+    categoryName: 'Motor și anexe', subcategory: 'pompa_tandem', subcategoryName: 'Pompă tandem',
+    quantity: 1, price: '125 RON',
+  }]));
+  const App = env.load('App.js').default;
+  let screen;
+  await act(async () => { screen = render(React.createElement(App)); });
+  await press(screen, 'Stoc piese', 'Pressable');
+  await press(screen, 'Categorii în stoc', 'Pressable');
+  await press(screen, 'Motor și anexe', 'Pressable');
+  await press(screen, 'Anexe motor', 'Pressable');
+  await press(screen, 'Injecție', 'Pressable');
+  await press(screen, 'Pompă tandem', 'Pressable');
+  assert.ok(screen.root.findAllByType('Text').some(node => text(node) === 'Pompa tandem de test'));
+  const [part] = env.snapshot().stock;
+  assert.equal(part.category, 'motor');
+  assert.equal(part.qrCode, 'KOW-671');
+  assert.equal(part.id, 'PUMP21');
+  assert.equal(part.quantity, 1);
+});
+
+test('R21 Categories and settings expose the engine tree without existing stock', async () => {
+  const env = fixture();
+  const App = env.load('App.js').default;
+  let screen;
+  await act(async () => { screen = render(React.createElement(App)); });
+  await press(screen, 'Categorii', 'Pressable');
+  await press(screen, 'Motor și anexe', 'Pressable');
+  await press(screen, 'Motor', 'Pressable');
+  assert.ok(screen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Distribuție și anexe'));
+  const AdminCategories = env.load('components/AdminCategories.js').default;
+  let adminScreen;
+  await act(async () => { adminScreen = render(React.createElement(AdminCategories, {
+    stock: [], historical: [], overrides: [], save: async () => {}, mutate: async () => {},
+  })); });
+  await press(adminScreen, 'Motor și anexe', 'Pressable');
+  await press(adminScreen, 'Anexe motor', 'Pressable');
+  await press(adminScreen, 'Injecție', 'Pressable');
+  await press(adminScreen, 'Pompă tandem', 'Pressable');
+  assert.ok(adminScreen.root.findAllByType('Pressable').some(node => node.props.accessibilityLabel === 'Salvează categoria'));
+});

```
