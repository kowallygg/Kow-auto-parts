import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { identity } from '../domain/inventory';

export async function collectPhotos(camera) {
  try {
    const permission = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permisiune necesară', camera ? 'Permite accesul la cameră.' : 'Permite accesul la fotografii.');
      return [];
    }
    const result = camera ? await ImagePicker.launchCameraAsync({ quality: 0.8 }) :
      await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsMultipleSelection: true, quality: 0.8 });
    if (result.canceled) return [];
    const directory = `${FileSystem.documentDirectory}kow-photos/`;
    await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
    const files = [];
    for (const asset of result.assets) {
      const extension = (asset.fileName || asset.uri).match(/\.(jpe?g|png|heic|heif|webp|gif)$/i)?.[1] || 'jpg';
      const to = `${directory}${identity()}.${extension}`;
      await FileSystem.copyAsync({ from: asset.uri, to });
      files.push(to);
    }
    return files;
  } catch {
    Alert.alert('Eroare', 'Fotografiile nu au putut fi salvate.');
    return [];
  }
}
