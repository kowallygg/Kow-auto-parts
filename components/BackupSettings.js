import React, { useRef, useState } from 'react';
import { Alert } from 'react-native';
import { Button, Text } from './Chrome';
import { FinanceCard } from './FinanceCards';
import { FormCheckbox } from './SpecialFormFields';
import SmartInput from './SmartInput';
import { chooseBackup, makeBackup, shareFile, stageBackup } from '../services/backupFiles';
import { theme } from '../config/theme';

export default function BackupSettings({ readSnapshot, restore, policy, onPolicy, history = false }) {
  const [preference, setPreference] = useState(policy || {});
  const [archives, setArchives] = useState([]);
  const readArchives = async () => {
    try {
      const fs = await import('expo-file-system');
      const directory = fs.documentDirectory + 'kow-backups/';
      if ((await fs.getInfoAsync(directory)).exists) setArchives((await fs.readDirectoryAsync(directory)).filter(name => name.endsWith('.zip')).sort().reverse());
    } catch (error) { setError(error.message); }
  };
  const savePreference = async () => {
    const time = preference.time || '23:00';
    const retention = Number(preference.retention || 7);
    if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) || !Number.isInteger(retention) || retention < 1 || retention > 90) {
      setError('Introdu ora HH:MM și o retenție de 1–90 de copii.'); return;
    }
    try { await onPolicy({ ...policy, ...preference, time, retention }); }
    catch (error) { setError(error.message); }
  };
  const [password, setPassword] = useState('');
  const [includePhotos, setIncludePhotos] = useState(true);
  const [preview, setPreview] = useState();
  const [file, setFile] = useState();
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const stopped = useRef(false);
  const run = async action => {
    if (lock.current) return;
    lock.current = true;
    stopped.current = false;
    setError('');
    setProgress(0);
    try { await action({ onProgress: setProgress, cancelled: () => stopped.current }); }
    catch (failure) { setError(failure.message); }
    finally { setProgress(null); lock.current = false; }
  };
  const submit = helpers => async () => {
    const snapshot = await readSnapshot();
    await makeBackup(snapshot, { ...helpers, includePhotos: true, password });
    const staged = await stageBackup(preview, helpers.onProgress, helpers.cancelled);
    if (helpers.cancelled()) { await staged.cleanup(); throw new Error('Operațiune anulată.'); }
    // Keep staged files if rollback itself fails.
    await restore(staged.data);
    setPreview(undefined);
  };
  return <FinanceCard>
    <SmartInput label="Parolă opțională" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" />
    <FormCheckbox label="Include fotografiile în backup" checked={includePhotos} onPress={() => setIncludePhotos(!includePhotos)} />
    {!includePhotos && <Text>Fotografiile nu vor putea fi recuperate din această arhivă.</Text>}
    <Button title="Creează backup ZIP" disabled={progress !== null} onPress={() => run(async helpers =>
      setFile(await makeBackup(await readSnapshot(), { ...helpers, password, includePhotos })))} />
    {file && <Button title="Distribuie arhiva ZIP" onPress={() => run(() => shareFile(file))} />}
    <Button title="Deschide backup ZIP" disabled={progress !== null} onPress={() => run(async () => setPreview(await chooseBackup(password)))} />
    {preview && <>
      <Text>{preview.manifest.date} · {preview.data.inventory.stock.length} piese · {Object.keys(preview.photos).length} fotografii</Text>
      {!preview.manifest.includesPhotos && <Text>Arhiva aleasă nu include fotografii.</Text>}
      <Button title="Restaurează" disabled={progress !== null} color={theme.danger} onPress={() => Alert.alert('Înlocuiești inventarul?', 'Se creează mai întâi o copie locală a datelor curente.', [
        { text: 'Renunță', style: 'cancel' }, { text: 'Înlocuiește', style: 'destructive', onPress: () => run(helpers => submit(helpers)()) },
      ])} />
    </>}
    {progress !== null && <><Text>Progres {progress}%</Text><Button title="Anulează operațiunea" onPress={() => { stopped.current = true; }} /></>}
    {onPolicy && <>
      <Text>Backup automat zilnic la deschiderea aplicației sau cât timp rămâne activă.</Text>
      <FormCheckbox label="Activează backupul zilnic" checked={!!preference.enabled} onPress={() => setPreference({ ...preference, enabled: !preference.enabled })} />
      <FormCheckbox label="Numai prin Wi-Fi" checked={!!preference.wifi} onPress={() => setPreference({ ...preference, wifi: !preference.wifi })} />
      <SmartInput label="Ora preferată" value={preference.time || '23:00'} onChangeText={time => setPreference({ ...preference, time })} />
      <SmartInput label="Număr de copii automate păstrate" keyboardType="number-pad" value={String(preference.retention ?? 7)}
        onChangeText={retention => setPreference({ ...preference, retention })} />
      <Button title="Salvează programarea" onPress={savePreference} />
      {policy?.lastSuccess && <Text>Ultimul backup · {policy.lastSuccess}</Text>}
      {policy?.lastError && <Text>{policy.lastError}</Text>}
    </>}
    {history && <>
      <Button title="Arată istoricul backupurilor" onPress={readArchives} />
      {archives.map(name => <Button key={name} title={name} onPress={() => run(async () => {
        const fs = await import('expo-file-system');
        await shareFile(fs.documentDirectory + 'kow-backups/' + name);
      })} />)}
    </>}
    {!!error && <Text style={{ color: theme.danger }}>{error}</Text>}
  </FinanceCard>;
}
