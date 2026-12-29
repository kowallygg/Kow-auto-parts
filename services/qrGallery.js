import { Alert } from 'react-native';
import { Camera } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';

export async function readQrFromGallery() {
  try {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        'Permisiune necesară',
        'Permite accesul la fotografii.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: false,
      quality: 1,
    });

    if (result.canceled || !result.assets?.length) return;

    const imageUri = result.assets[0].uri;

    const codes = await Camera.scanFromURLAsync(
      imageUri,
      ['qr']
    );

    if (!codes || codes.length === 0) {
      Alert.alert(
        'Cod QR negăsit',
        'Fotografia selectată nu conține un cod QR care poate fi citit. Încearcă o fotografie mai clară.'
      );
      return;
    }

    if (codes.length === 1) return codes[0].data;
    else Alert.alert('Mai multe coduri QR', 'Alege o fotografie cu o singură etichetă.');
  } catch (error) {
    console.log('Eroare la citirea QR din fotografie:', error);
    Alert.alert(
      'Eroare',
      'Nu am putut citi codul QR din fotografie.'
    );
  }
}
