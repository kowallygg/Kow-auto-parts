import { theme } from '../../config/theme';

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';

import AsyncStorage from '@react-native-async-storage/async-storage';
import PartArt from '../../components/PartArt';
import { bodyworkSubcategories } from '../../config/categories';
import { fold } from '../../domain/inventory';

const STORAGE_KEY = '@kow_caroserie_subcategorii';

export default function CaroserieExterior({
  onSelectSubcategory,
  goBack,
  category = 'caroserie',
  categoryName = 'Caroserie și exterior',
}) {
  const defaults = category === 'caroserie' ? bodyworkSubcategories : [];
  const key = category === 'caroserie' ? STORAGE_KEY : `${STORAGE_KEY}_${category}`;
  const [subcategories, setSubcategories] = useState(defaults);

  const [newSubcategory, setNewSubcategory] = useState('');

  useEffect(() => {
    loadSubcategories();
  }, []);

  const loadSubcategories = async () => {
    try {
      const saved = await AsyncStorage.getItem(key);

      if (saved) {
        const custom = JSON.parse(saved);

        setSubcategories([
          ...defaults,
          ...custom.filter(item => !['spoiler', 'element caroserie'].includes(fold(item.name))),
        ]);
      }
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

    if (exists || (category === 'caroserie' && ['spoiler', 'element caroserie'].includes(fold(name)))) {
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

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} style={styles.backButton}>
          <Text style={styles.backText}>‹ Înapoi</Text>
        </TouchableOpacity>

        <Text style={styles.title}>{categoryName}</Text>

        <Text style={styles.subtitle}>
          Alege subcategoria piesei
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.grid}>
          {subcategories.map(item => (
            <TouchableOpacity
              key={item.id}
              style={styles.categoryButton}
              onPress={() => selectSubcategory(item)}
              activeOpacity={0.75}
            >
              <View style={styles.iconContainer}>
                <PartArt id={item.id} />
              </View>

              <Text style={styles.categoryText}>
                {item.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.addSection}>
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
        </View>
      </ScrollView>
    </View>
  );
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

  categoryButton: {
    width: '48%',
    minHeight: 112,
    backgroundColor: theme.surface,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: theme.border,
  },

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
