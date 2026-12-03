import { Linking, TurboModuleRegistry } from 'react-native';
import * as Sharing from 'expo-sharing';

export const canShareMultiple = () => Boolean(TurboModuleRegistry.get('RNShare'));

export async function shareListing({ message, photos }) {
  if (photos.length && canShareMultiple()) {
    const NativeShare = require('react-native-share').default;
    await NativeShare.open({ message, urls: photos, type: 'image/*', failOnCancel: false });
    return;
  }
  await Linking.openURL(`https://wa.me/?text=${encodeURIComponent(message)}`);
}

export async function sharePhoto(uri) {
  if (!await Sharing.isAvailableAsync()) throw new Error('Partajarea fotografiilor nu este disponibilă pe acest dispozitiv.');
  await Sharing.shareAsync(uri);
}
