import { Linking, TurboModuleRegistry } from 'react-native';

export async function shareListing({ message, photos }) {
  if (photos.length) {
    if (!TurboModuleRegistry.get('RNShare')) throw new Error('Partajarea textului cu fotografii necesită versiunea nativă KOW AUTO PARTS.');
    const NativeShare = require('react-native-share').default;
    await NativeShare.open({ message, urls: photos, type: 'image/*', failOnCancel: false });
    return;
  }
  await Linking.openURL(`https://wa.me/?text=${encodeURIComponent(message)}`);
}
