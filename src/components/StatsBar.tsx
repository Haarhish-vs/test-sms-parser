import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ParsedTransaction } from '../utils/smsParser';

interface StatsBarProps {
  totalSmsScanned: number;
  transactions: ParsedTransaction[];
}

export default function StatsBar({ totalSmsScanned, transactions }: StatsBarProps) {
  const credits = transactions.filter(t => t.transactionType === 'CREDIT');
  const debits = transactions.filter(t => t.transactionType === 'DEBIT');

  const totalCredited = credits.reduce((sum, t) => sum + (t.amount || 0), 0);
  const totalDebited = debits.reduce((sum, t) => sum + (t.amount || 0), 0);

  return (
    <View style={styles.container}>
      {/* Top row: scan stats */}
      <View style={styles.scanRow}>
        <View style={styles.scanStat}>
          <Text style={styles.scanValue}>{totalSmsScanned}</Text>
          <Text style={styles.scanLabel}>SMS Scanned</Text>
        </View>
        <View style={styles.scanDivider} />
        <View style={styles.scanStat}>
          <Text style={styles.scanValue}>{transactions.length}</Text>
          <Text style={styles.scanLabel}>Transactions</Text>
        </View>
        <View style={styles.scanDivider} />
        <View style={styles.scanStat}>
          <Text style={[styles.scanValue, { color: '#22c55e' }]}>{credits.length}</Text>
          <Text style={styles.scanLabel}>Credits</Text>
        </View>
        <View style={styles.scanDivider} />
        <View style={styles.scanStat}>
          <Text style={[styles.scanValue, { color: '#ef4444' }]}>{debits.length}</Text>
          <Text style={styles.scanLabel}>Debits</Text>
        </View>
      </View>

      {/* Bottom row: totals */}
      <View style={styles.totalsRow}>
        <View style={styles.totalItem}>
          <Text style={styles.totalLabel}>Total Credited</Text>
          <Text style={[styles.totalValue, { color: '#22c55e' }]}>
            + ₹{totalCredited.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </Text>
        </View>
        <View style={styles.totalDivider} />
        <View style={styles.totalItem}>
          <Text style={styles.totalLabel}>Total Debited</Text>
          <Text style={[styles.totalValue, { color: '#ef4444' }]}>
            - ₹{totalDebited.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginBottom: 20,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  scanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  scanStat: {
    flex: 1,
    alignItems: 'center',
  },
  scanValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  scanLabel: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.4)',
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  scanDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  totalsRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  totalItem: {
    flex: 1,
    padding: 14,
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.35)',
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  totalValue: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  totalDivider: {
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
});
