import React, { useEffect, useRef, useState } from 'react';
import { Alert, AppState, Platform } from 'react-native';
import { authenticateBiometric, configureLock, disableLock, readLock, unlockLock } from '../services/appLock';
import { Button, Text, View } from './Chrome';
import SmartInput from './SmartInput';
import { FinanceCard } from './FinanceCards';
import { FormCheckbox } from './SpecialFormFields';
import { theme } from '../config/theme';

export function useDeviceLock() {
  const mobile = ['android', 'ios'].includes(Platform?.OS);
  const [settings, setSettings] = useState(null);
  const [locked, setLocked] = useState(mobile);
  const [error, setError] = useState('');
  const activity = useRef(Date.now());
  const touch = () => { activity.current = Date.now(); };
  useEffect(() => {
    if (!mobile) return undefined;
    let live = true;
    readLock().then(value => {
      if (live) { setSettings(value); setLocked(!!value); }
    }).catch(() => { if (live) setError('Seiful dispozitivului este indisponibil. Redeschide aplicația.'); });
    return () => { live = false; };
  }, [mobile]);
  useEffect(() => {
    if (!settings || locked) return undefined;
    const evaluate = () => {
      if (Date.now() - activity.current >= settings.minutes * 60000) setLocked(true);
    };
    const listener = AppState?.addEventListener?.('change', state => { if (state === 'active') evaluate(); });
    const timer = setInterval(evaluate, 1000);
    return () => { listener?.remove(); clearInterval(timer); };
  }, [settings, locked]);
  return { mobile, settings, locked, error, touch,
    accept(value) { touch(); setSettings(value); setLocked(false); },
  };
}

export function LockScreen({ control }) {
  const [input, setInput] = useState('');
  const [recovery, setRecovery] = useState(false);
  const running = useRef(false);
  const run = async action => {
    if (running.current) return;
    running.current = true;
    try { await action(); }
    catch (error) { Alert.alert('Deblocare indisponibilă', error.message); }
    finally { running.current = false; setInput(''); }
  };
  return <View style={{ flex: 1, backgroundColor: theme.background, justifyContent: 'center', padding: 18 }}>
    <FinanceCard>
      <Text style={{ fontWeight: '800' }}>KOW AUTO PARTS · Acces protejat</Text>
      {control.error ? <Text>{control.error}</Text> : !control.settings ? <Text>Se verifică securitatea dispozitivului.</Text> : <>
        <SmartInput label={recovery ? 'Cod de recuperare' : 'PIN'} secureTextEntry value={input} onChangeText={setInput}
          keyboardType={recovery ? 'default' : 'number-pad'} autoCapitalize="none" />
        <Button title="Deblochează" onPress={() => run(async () => control.accept(await unlockLock(input.trim(), recovery)))} />
        {!recovery && control.settings.biometrics && <Button title="Deblochează biometric" onPress={() => run(async () => {
          if (await authenticateBiometric()) control.accept(control.settings);
        })} />}
        <Button title={recovery ? 'Folosește PIN' : 'Recuperare cu codul salvat'} onPress={() => { setInput(''); setRecovery(!recovery); }} />
      </>}
    </FinanceCard>
  </View>;
}

export function SecuritySettings({ control }) {
  const [pin, setPin] = useState('');
  const [repeat, setRepeat] = useState('');
  const [minutes, setMinutes] = useState('5');
  const [biometrics, setBio] = useState(false);
  const [recovery, setRecovery] = useState('');
  return <FinanceCard>
    {!control.mobile ? <Text>Blocarea este disponibilă în aplicația nativă Android și iOS.</Text> : <>
      <SmartInput secureTextEntry keyboardType="number-pad" label={control.settings ? 'PIN actual' : 'PIN nou'} value={pin} onChangeText={setPin} />
      {control.settings ? <Button title="Dezactivează blocarea" onPress={async () => {
        try { await disableLock(pin); control.accept(null); setPin(''); }
        catch (error) { Alert.alert('Eroare', error.message); }
      }} /> : <>
        <SmartInput secureTextEntry keyboardType="number-pad" label="Repetă PIN-ul" value={repeat} onChangeText={setRepeat} />
        <SmartInput label="Minute de inactivitate" keyboardType="number-pad" value={minutes} onChangeText={setMinutes} />
        <FormCheckbox label="Permite biometrie" checked={biometrics} onPress={() => setBio(!biometrics)} />
        <Button title="Activează blocarea" onPress={async () => {
          try {
            if (pin !== repeat) throw new Error('PIN-urile trebuie să coincidă.');
            const result = await configureLock(pin, Number(minutes), biometrics);
            setRecovery(result.recovery); control.accept(result.settings); setPin(''); setRepeat('');
          } catch (error) { Alert.alert('Eroare', error.message); }
        }} />
      </>}
      {!!recovery && <Text selectable>Salvează separat codul de recuperare. {recovery}</Text>}
    </>}
    <Text>Parolele și PIN-ul sunt excluse din backup.</Text>
  </FinanceCard>;
}
