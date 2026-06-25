import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  PermissionsAndroid,
  Platform,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

export default function PermissionScreen() {
  const router = useRouter();
  const [permissionStatus, setPermissionStatus] = useState<
    'undetermined' | 'granted' | 'denied'
  >('undetermined');
  const [isChecking, setIsChecking] = useState(false);

  // Animation values
  const fadeAnim = useState(new Animated.Value(0))[0];
  const slideAnim = useState(new Animated.Value(30))[0];
  const pulseAnim = useState(new Animated.Value(1))[0];

  useEffect(() => {
    // Entrance animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    // Pulse animation for the icon
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Check if permission is already granted
    checkExistingPermission();
  }, []);

  const checkExistingPermission = async () => {
    if (Platform.OS !== 'android') return;

    try {
      const result = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_SMS
      );
      if (result) {
        console.log('[Permission] SMS permission already granted');
        setPermissionStatus('granted');
      }
    } catch (error) {
      console.error('[Permission] Error checking permission:', error);
    }
  };

  const requestPermission = async () => {
    if (Platform.OS !== 'android') {
      Alert.alert('Android Only', 'SMS reading is only available on Android.');
      return;
    }

    setIsChecking(true);
    console.log('[Permission] Requesting READ_SMS permission...');

    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.READ_SMS,
        {
          title: 'SMS Permission Required',
          message:
            'SpendSmart needs access to your SMS messages to read and analyze your bank transaction history. No data is sent to any server.',
          buttonNeutral: 'Ask Later',
          buttonNegative: 'Deny',
          buttonPositive: 'Allow',
        }
      );

      console.log('[Permission] Permission result:', granted);

      if (granted === PermissionsAndroid.RESULTS.GRANTED) {
        setPermissionStatus('granted');
        console.log('[Permission] SMS permission granted! Navigating to transactions...');
        // Small delay for visual feedback
        setTimeout(() => {
          router.push('/transactions');
        }, 500);
      } else if (granted === PermissionsAndroid.RESULTS.DENIED) {
        setPermissionStatus('denied');
        Alert.alert(
          'Permission Denied',
          'SMS permission is required to read your transaction messages. Please grant the permission to continue.',
          [{ text: 'OK' }]
        );
      } else if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
        setPermissionStatus('denied');
        Alert.alert(
          'Permission Permanently Denied',
          'You have permanently denied SMS permission. Please go to Settings > Apps > SpendSmart > Permissions and enable SMS permission manually.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('[Permission] Error requesting permission:', error);
      Alert.alert('Error', 'An error occurred while requesting permission.');
    } finally {
      setIsChecking(false);
    }
  };

  const navigateToTransactions = () => {
    router.push('/transactions');
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0A0E27', '#111642', '#0A0E27']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* Decorative circles */}
      <View style={styles.decorativeCircle1} />
      <View style={styles.decorativeCircle2} />

      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        {/* Icon */}
        <Animated.View
          style={[
            styles.iconContainer,
            { transform: [{ scale: pulseAnim }] },
          ]}
        >
          <View style={styles.iconGlow} />
          <Text style={styles.icon}>💳</Text>
        </Animated.View>

        {/* Title */}
        <Text style={styles.title}>SpendSmart</Text>
        <Text style={styles.subtitle}>SMS Parser Test</Text>

        {/* Description */}
        <View style={styles.descriptionCard}>
          <Text style={styles.descriptionText}>
            This app reads bank and UPI transaction SMS stored on your device to
            display your transaction history.
          </Text>
          <View style={styles.bulletPoints}>
            <Text style={styles.bullet}>
              🔒  Your data stays on your device
            </Text>
            <Text style={styles.bullet}>
              📱  Reads only from Android SMS inbox
            </Text>
            <Text style={styles.bullet}>
              🏦  Supports SBI, HDFC, ICICI, Axis & more
            </Text>
            <Text style={styles.bullet}>
              💸  Detects UPI, GPay, PhonePe, Paytm
            </Text>
          </View>
        </View>

        {/* Permission Status */}
        {permissionStatus !== 'undetermined' && (
          <View
            style={[
              styles.statusBadge,
              permissionStatus === 'granted'
                ? styles.statusGranted
                : styles.statusDenied,
            ]}
          >
            <Text style={styles.statusText}>
              {permissionStatus === 'granted'
                ? '✓ Permission Granted'
                : '✕ Permission Denied'}
            </Text>
          </View>
        )}

        {/* Action Button */}
        {permissionStatus === 'granted' ? (
          <TouchableOpacity
            style={[styles.button, styles.buttonSuccess]}
            activeOpacity={0.8}
            onPress={navigateToTransactions}
          >
            <Text style={styles.buttonText}>View Transaction History →</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.button, isChecking && styles.buttonDisabled]}
            activeOpacity={0.8}
            onPress={requestPermission}
            disabled={isChecking}
          >
            <Text style={styles.buttonText}>
              {isChecking ? 'Requesting...' : '🔐  Grant SMS Permission'}
            </Text>
          </TouchableOpacity>
        )}

        {/* Footer */}
        <Text style={styles.footer}>
          POC Build • Android Only • No data leaves your device
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E27',
  },
  decorativeCircle1: {
    position: 'absolute',
    top: -100,
    right: -80,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(99, 102, 241, 0.08)',
  },
  decorativeCircle2: {
    position: 'absolute',
    bottom: -60,
    left: -100,
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(34, 197, 94, 0.06)',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 28,
    backgroundColor: 'rgba(99, 102, 241, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  iconGlow: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(99, 102, 241, 0.06)',
  },
  icon: {
    fontSize: 44,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -1,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.4)',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 32,
  },
  descriptionCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: 24,
  },
  descriptionText: {
    fontSize: 14,
    lineHeight: 22,
    color: 'rgba(255, 255, 255, 0.65)',
    textAlign: 'center',
    marginBottom: 16,
  },
  bulletPoints: {
    gap: 10,
  },
  bullet: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.55)',
    lineHeight: 20,
  },
  statusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 20,
  },
  statusGranted: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
  },
  statusDenied: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  button: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: '#6366f1',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  buttonSuccess: {
    backgroundColor: '#22c55e',
    shadowColor: '#22c55e',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  footer: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.2)',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
});
