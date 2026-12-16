import EngineForm from '../EngineForm';
import { engineSchema } from '../../config/engineForms';
import React from 'react';
import { StyleSheet } from 'react-native';
import AppHeader from '../../components/AppHeader';
import { Button, View } from '../../components/Chrome';
import PageScroll from '../../components/PageScroll';
import { theme } from '../../config/theme';
import BaraFataForm from './BaraFataForm';
import { bodyworkForms } from './registry';

export default function SpecialFormPage({ id, title, onBack, onContinue, saving, beforeSave, ...formProps }) {
  const Form = id === 'bara_fata' ? BaraFataForm : bodyworkForms[id] || (engineSchema(id) && EngineForm);
  return <View style={styles.page}>
    <AppHeader title={title} onBack={onBack} />
    <PageScroll header={false} scrollId={`bodywork:${id}`} contentContainerStyle={styles.content}>
      <Form key={id} id={id} {...formProps} saving={saving} />
      {beforeSave}
      {onContinue && <Button title="✓ Salvează datele și continuă" color={theme.success} onPress={onContinue} disabled={saving} />}
    </PageScroll>
  </View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.background },
  content: { padding: 14, paddingBottom: 40 },
});
