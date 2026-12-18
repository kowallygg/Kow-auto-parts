import { categoryTree } from '../../domain/categoryAdmin';
import PageScroll from '../../components/PageScroll';
import { Button, Text, TextInput, TouchableOpacity, View } from '../../components/Chrome';
import { theme } from '../../config/theme';

import React, { useState, useEffect } from 'react';
import { StyleSheet, Alert } from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import CategoryTile from '../../components/CategoryTile';
import { bodyworkSubcategories, trimSubcategory } from '../../config/categories';
import { fold } from '../../domain/inventory';

const STORAGE_KEY = '@kow_caroserie_subcategorii';

const noOverrides = [];

export default function CaroserieExterior({
  onSelectSubcategory,
  goBack,
  category = 'caroserie',
  categoryName = 'Caroserie și exterior',
  browseParts,
  onBrowseAll,
  embedded,
  overrides = noOverrides,
}) {
  const defaults = categoryTree(overrides, category);
  const key = category === 'caroserie' ? STORAGE_KEY : `${STORAGE_KEY}_${category}`;
  const [subcategories, setSubcategories] = useState(defaults);

  const [newSubcategory, setNewSubcategory] = useState('');

  useEffect(() => {
    loadSubcategories();
  }, [category, overrides]);

  const loadSubcategories = async () => {
    try {
      const saved = await AsyncStorage.getItem(key);

      if (saved) {
        const custom = JSON.parse(saved);

        setSubcategories([
          ...defaults,
          ...custom.filter(item => !['spoiler', 'element caroserie', 'trim'].includes(fold(item.name))),

        ]);
      } else setSubcategories(defaults);
    } catch (error) {
      console.log('Eroare la încărcarea subcategoriilor:', error);
    }
  };

  const addSubcategory = async () => {
    const name = newSubcategory.trim();

    if (!name) {
      Alert.alert('Atenție', 'Introdu numele subcategoriei.');
      return;
    }

    const exists = subcategories.some(
      item => fold(item.name) === fold(name)
    );

    if (exists || (category === 'caroserie' && ['spoiler', 'element caroserie', 'trim'].includes(fold(name)))) {
      Alert.alert('Atenție', 'Această subcategorie există deja.');
      return;
    }

    const newItem = {
      id: `custom_${Date.now()}`,
      name,
      icon: 'custom',
      custom: true,
    };

    const updated = [...subcategories, newItem];

    try {
      const saved = JSON.parse(await AsyncStorage.getItem(key) || '[]');
      const customOnly = [...saved, newItem];

      await AsyncStorage.setItem(
        key,
        JSON.stringify(customOnly)
      );

      setSubcategories(updated);
      setNewSubcategory('');

      Alert.alert('Succes', 'Subcategoria a fost salvată.');
    } catch (error) {
      Alert.alert('Eroare', 'Subcategoria nu a putut fi salvată.');
    }
  };

  const selectSubcategory = (item) => {
    if (onSelectSubcategory) {
      onSelectSubcategory(item);
    } else {
      Alert.alert(
        item.name,
        'Formularul acestei subcategorii va fi conectat în etapa următoare.'
      );
    }
  };

  const content = <>
        {browseParts && onBrowseAll && <Button title={`Toate piesele din categorie · ${browseParts.reduce((total, part) => total + Number(part.quantity ?? 1), 0)} buc.`}
          onPress={onBrowseAll} />}
        <View style={styles.grid}>
          {[...new Map([...subcategories, ...(browseParts || []).filter(part => part.subcategory && !(category === 'caroserie' && trimSubcategory({ id: part.subcategory, name: part.subcategoryName })) && !subcategories.some(item => item.id === part.subcategory))
            .map(part => ({ id: part.subcategory, name: part.subcategoryName || part.subcategory }))].map(item => [item.id, item])).values()].map(item => (
            <CategoryTile key={item.id} label={item.name} art={item.id} twoColumns
              count={browseParts?.filter(part => part.subcategory === item.id || item.id === 'trim' && trimSubcategory({ id: part.subcategory, name: part.subcategoryName })).reduce((total, part) => total + Number(part.quantity ?? 1), 0)}
              onPress={() => selectSubcategory(item)} />
          ))}
        </View>

        {!browseParts && <View style={styles.addSection}>
          <Text style={styles.addTitle}>
            + Adaugă subcategorie nouă
          </Text>

          <TextInput
            style={styles.input}
            value={newSubcategory}
            onChangeText={setNewSubcategory}
            placeholder="Numele subcategoriei"
            placeholderTextColor="#888"
          />

          <TouchableOpacity
            style={styles.addButton}
            onPress={addSubcategory}
          >
            <Text style={styles.addButtonText}>
              Salvează subcategoria
            </Text>
          </TouchableOpacity>
        </View>}
  </>;
  if (embedded) return content;
  return <View style={styles.container}>
    <PageScroll scrollId="subcategories" contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {content}
    </PageScroll>
  </View>;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },

  header: {
    padding: 20,
    paddingTop: 45,
  },

  backButton: {
    marginBottom: 20,
  },

  backText: {
    color: theme.link,
    fontSize: 16,
  },

  title: {
    color: theme.text,
    fontSize: 24,
    fontWeight: 'bold',
  },

  subtitle: {
    color: theme.muted,
    fontSize: 14,
    marginTop: 6,
  },

  content: {
    padding: 15,
    paddingBottom: 40,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  categoryButton: { width: '48%', marginBottom: 8 },

  iconContainer: {
    width: 55,
    height: 55,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 7,
  },

  categoryText: {
    color: theme.text,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },

  addSection: {
    marginTop: 20,
    padding: 15,
    backgroundColor: theme.surface,
    borderRadius: 12,
  },

  addTitle: {
    color: theme.text,
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 12,
  },

  input: {
    backgroundColor: theme.surface,
    color: theme.text,
    borderRadius: 8,
    padding: 13,
    borderWidth: 1,
    borderColor: theme.border,
    marginBottom: 12,
  },

  addButton: {
    backgroundColor: theme.success,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },

  addButtonText: {
    color: theme.inverse,
    fontWeight: 'bold',
  },
});
