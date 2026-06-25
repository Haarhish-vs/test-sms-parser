import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Alert,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { getSmsList } from '../modules/expo-sms-inbox';
import { parseAllTransactions, ParsedTransaction, RawSms } from '../src/utils/smsParser';
import TransactionCard from '../src/components/TransactionCard';
import StatsBar from '../src/components/StatsBar';

export default function TransactionsScreen() {
  const router = useRouter();
  const [transactions, setTransactions] = useState<ParsedTransaction[]>([]);
  const [totalSmsScanned, setTotalSmsScanned] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTransactions = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    console.log('[Transactions] Starting SMS load...');

    try {
      // Step 1: Read all SMS from device
      console.log('[Transactions] Calling native module to read SMS...');
      const rawSms = await getSmsList();
      console.log(`[Transactions] Received ${rawSms.length} raw SMS messages`);
      setTotalSmsScanned(rawSms.length);

      // Step 2: Filter and parse financial transactions
      console.log('[Transactions] Parsing financial transactions...');
      const parsed = parseAllTransactions(rawSms as RawSms[]);
      console.log(`[Transactions] Found ${parsed.length} financial transactions`);

      setTransactions(parsed);
      setHasLoaded(true);

      if (parsed.length === 0) {
        console.log('[Transactions] No financial SMS found on device');
      }
    } catch (err: any) {
      console.error('[Transactions] Error loading SMS:', err);
      const errorMessage = err?.message || 'Failed to read SMS from device';
      setError(errorMessage);
      Alert.alert(
        'Error Reading SMS',
        `${errorMessage}\n\nMake sure SMS permission is granted and try again.`,
        [{ text: 'OK' }]
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  const renderTransaction = useCallback(
    ({ item, index }: { item: ParsedTransaction; index: number }) => (
      <TransactionCard transaction={item} index={index} />
    ),
    []
  );

  const keyExtractor = useCallback(
    (item: ParsedTransaction) => item.id,
    []
  );

  const renderHeader = () => (
    <View>
      {/* Stats */}
      {hasLoaded && (
        <StatsBar
          totalSmsScanned={totalSmsScanned}
          transactions={transactions}
        />
      )}

      {/* Truecaller/External App Disclaimer */}
      {hasLoaded && (
        <View style={styles.disclaimerContainer}>
          <Text style={styles.disclaimerText}>
            ℹ️  <Text style={{ fontWeight: 'bold', color: 'rgba(255,255,255,0.7)' }}>Disclaimer:</Text> Only SMS stored in the system SMS database are accessible. Transactions appearing only inside other apps (like Truecaller, WhatsApp, or bank notification feeds) without a real SMS in your inbox cannot be read.
          </Text>
        </View>
      )}

      {/* Section title */}
      {transactions.length > 0 && (
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Transactions</Text>
          <Text style={styles.sectionCount}>{transactions.length}</Text>
        </View>
      )}
    </View>
  );

  const renderEmpty = () => {
    if (isLoading) return null;

    if (!hasLoaded) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📲</Text>
          <Text style={styles.emptyTitle}>Ready to Scan</Text>
          <Text style={styles.emptyText}>
            Tap the button above to load and analyze your SMS messages for
            financial transactions.
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyIcon}>🔍</Text>
        <Text style={styles.emptyTitle}>No Transactions Found</Text>
        <Text style={styles.emptyText}>
          {totalSmsScanned === 0
            ? 'No SMS messages found on this device. Make sure the device has bank/UPI SMS stored.'
            : `Scanned ${totalSmsScanned} SMS messages but no financial transactions were detected. Try checking if you have bank/UPI SMS on this device.`}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0A0E27', '#111642', '#0A0E27']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerTextContainer}>
          <Text style={styles.headerTitle}>Transaction History</Text>
          <Text style={styles.headerSubtitle}>SpendSmart SMS Parser</Text>
        </View>
      </View>

      {/* Load Button */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.loadButton, isLoading && styles.loadButtonDisabled]}
          activeOpacity={0.8}
          onPress={loadTransactions}
          disabled={isLoading}
        >
          {isLoading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color="#FFFFFF" size="small" />
              <Text style={styles.loadButtonText}>
                Scanning SMS Messages...
              </Text>
            </View>
          ) : (
            <Text style={styles.loadButtonText}>
              {hasLoaded ? '🔄  Reload Transaction History' : '📊  Load Transaction History'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Error Display */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>⚠ {error}</Text>
        </View>
      )}

      {/* Transaction List */}
      <FlatList
        data={transactions}
        renderItem={renderTransaction}
        keyExtractor={keyExtractor}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0E27',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 52,
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 20,
    color: '#FFFFFF',
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.35)',
    fontWeight: '500',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  buttonContainer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  loadButton: {
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    backgroundColor: '#6366f1',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  loadButtonDisabled: {
    opacity: 0.7,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  loadButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  errorContainer: {
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  errorText: {
    fontSize: 13,
    color: '#ef4444',
    fontWeight: '500',
  },
  listContent: {
    paddingBottom: 40,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.6)',
    letterSpacing: 0.5,
  },
  sectionCount: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.3)',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingTop: 60,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.4)',
    textAlign: 'center',
    lineHeight: 22,
  },
  disclaimerContainer: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 16,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(99, 102, 241, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.15)',
  },
  disclaimerText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.55)',
    lineHeight: 18,
  },
});
