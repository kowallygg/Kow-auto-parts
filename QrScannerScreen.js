import { Text, TouchableOpacity, View } from './components/Chrome';
import { theme } from './config/theme';

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { CameraView, Camera } from 'expo-camera';

export default function QrScannerScreen({ onCodeScanned, onClose }) {
  const [permission, setPermission] = useState(null);
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    let mounted = true;

    const requestPermission = async () => {
      try {
        const result = await Camera.requestCameraPermissionsAsync();
        if (mounted) setPermission(result.granted);
      } catch (error) {
        if (mounted) setPermission(false);
      }
    };

    requestPermission();

    return () => {
      mounted = false;
    };
  }, []);

  const handleBarcodeScanned = ({ data }) => {
    if (scanned || !data) return;

    setScanned(true);

    if (typeof onCodeScanned === 'function') {
      onCodeScanned(String(data));
    }
  };

  const retryScan = () => {
    setScanned(false);
  };

  if (permission === null) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#60A5FA" />
        <Text style={styles.message}>
          Se solicită accesul la cameră...
        </Text>
      </View>
    );
  }

  if (permission === false) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>
          Aplicația nu are permisiunea de a utiliza camera.
        </Text>

        <TouchableOpacity
          style={styles.closeButton}
          onPress={onClose}
        >
          <Text style={styles.buttonText}>Înapoi</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: ['qr'],
        }}
        onBarcodeScanned={
          scanned ? undefined : handleBarcodeScanned
        }
      />

      <View style={styles.overlay}>
        <Text style={styles.title}>
          Scanează codul QR
        </Text>

        <Text style={styles.subtitle}>
          Încadrează codul QR în zona centrală.
        </Text>

        <View style={styles.scanFrame} />

        {scanned ? (
          <View style={styles.retryArea}>
            <Text style={styles.scannedMessage}>
              Cod citit. Poți încerca alt cod.
            </Text>

            <TouchableOpacity
              style={styles.retryButton}
              onPress={retryScan}
            >
              <Text style={styles.buttonText}>
                ↻ Încearcă din nou
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <Text style={styles.hint}>
            Așteaptă citirea codului...
          </Text>
        )}

        <TouchableOpacity
          style={styles.closeButton}
          onPress={onClose}
        >
          <Text style={styles.buttonText}>
            ✕ Închide scanarea
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  center: {
    flex: 1,
    backgroundColor: theme.surface,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  message: {
    color: theme.text,
    fontSize: 15,
    textAlign: 'center',
    marginTop: 16,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.18)',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 65,
    paddingBottom: 45,
  },
  title: {
    color: theme.text,
    fontSize: 23,
    fontWeight: '800',
  },
  subtitle: {
    color: theme.text,
    fontSize: 14,
    marginTop: -45,
  },
  scanFrame: {
    width: 245,
    height: 245,
    borderWidth: 3,
    borderColor: theme.border,
    borderRadius: 18,
    backgroundColor: 'transparent',
  },
  hint: {
    color: theme.text,
    fontSize: 13,
    marginTop: 10,
  },
  retryArea: {
    alignItems: 'center',
    marginTop: 8,
  },
  scannedMessage: {
    color: theme.text,
    fontSize: 13,
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: theme.link,
    paddingVertical: 13,
    paddingHorizontal: 24,
    borderRadius: 10,
  },
  closeButton: {
    backgroundColor: theme.danger,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 10,
  },
  buttonText: {
    color: theme.inverse,
    fontSize: 15,
    fontWeight: '800',
  },
});
