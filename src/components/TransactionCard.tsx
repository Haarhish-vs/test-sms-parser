import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import { ParsedTransaction } from '../utils/smsParser';

interface TransactionCardProps {
  transaction: ParsedTransaction;
  index: number;
}

const BANK_COLORS: Record<string, string> = {
  SBI: '#1a5276',
  HDFC: '#004c8f',
  ICICI: '#f58220',
  AXIS: '#97144d',
  KOTAK: '#ed1c24',
  PNB: '#0f3d6e',
  BOB: '#f47920',
  CANARA: '#ffd700',
  UNION: '#003399',
  IDBI: '#00693e',
  PAYTM: '#00b9f5',
  GPAY: '#4285f4',
  PHONEPE: '#5f259f',
  UPI: '#4caf50',
};

function getBankColor(sender: string): string {
  const upperSender = sender.toUpperCase();
  for (const [key, color] of Object.entries(BANK_COLORS)) {
    if (upperSender.includes(key)) return color;
  }
  return '#6366f1'; // Default indigo
}

function getBankName(sender: string): string {
  const upperSender = sender.toUpperCase();
  const banks = [
    'SBI', 'HDFC', 'ICICI', 'AXIS', 'KOTAK', 'PNB', 'BOB',
    'CANARA', 'UNION', 'IDBI', 'PAYTM', 'GPAY', 'PHONEPE', 'UPI',
    'CRED', 'AMAZON', 'RAZORPAY', 'BHARATPE',
  ];
  for (const bank of banks) {
    if (upperSender.includes(bank)) return bank;
  }
  return sender.replace(/^[A-Z]{2}-/, '').substring(0, 8);
}

function formatAmount(amount: number | null): string {
  if (amount === null) return '—';
  return '₹' + amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export default function TransactionCard({ transaction, index }: TransactionCardProps) {
  const [expanded, setExpanded] = useState(false);

  const bankColor = getBankColor(transaction.sender);
  const bankName = getBankName(transaction.sender);

  const isDebit = transaction.transactionType === 'DEBIT';
  const isCredit = transaction.transactionType === 'CREDIT';
  const amountColor = isDebit ? '#ef4444' : isCredit ? '#22c55e' : '#94a3b8';
  const amountPrefix = isDebit ? '- ' : isCredit ? '+ ' : '';
  const typeIcon = isDebit ? '↗' : isCredit ? '↙' : '•';
  const typeLabel = isDebit ? 'Debit' : isCredit ? 'Credit' : 'Unknown';

  return (
    <Animated.View style={[styles.card, { opacity: 1 }]}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => setExpanded(!expanded)}
        style={styles.cardInner}
      >
        {/* Top Row: Bank badge + Amount */}
        <View style={styles.topRow}>
          <View style={styles.leftSection}>
            <View style={[styles.bankBadge, { backgroundColor: bankColor + '30' }]}>
              <Text style={[styles.bankBadgeText, { color: bankColor }]}>
                {bankName}
              </Text>
            </View>
            <View style={[styles.typeBadge, { backgroundColor: amountColor + '20' }]}>
              <Text style={[styles.typeIcon, { color: amountColor }]}>
                {typeIcon}
              </Text>
              <Text style={[styles.typeLabel, { color: amountColor }]}>
                {typeLabel}
              </Text>
            </View>
          </View>
          <Text style={[styles.amount, { color: amountColor }]}>
            {amountPrefix}{formatAmount(transaction.amount)}
          </Text>
        </View>

        {/* Merchant */}
        {transaction.merchant && (
          <View style={styles.merchantRow}>
            <Text style={styles.merchantIcon}>🏪</Text>
            <Text style={styles.merchantText} numberOfLines={1}>
              {transaction.merchant}
            </Text>
          </View>
        )}

        {/* Date + Sender */}
        <View style={styles.bottomRow}>
          <View style={styles.dateSection}>
            <Text style={styles.dateText}>
              {formatDate(transaction.date)}
            </Text>
            <Text style={styles.timeSeparator}>•</Text>
            <Text style={styles.timeText}>
              {formatTime(transaction.date)}
            </Text>
          </View>
          <Text style={styles.senderText} numberOfLines={1}>
            {transaction.sender}
          </Text>
        </View>

        {/* Parse status indicator */}
        {!transaction.isParsed && (
          <View style={styles.unparsedBadge}>
            <Text style={styles.unparsedText}>⚠ Partial parse</Text>
          </View>
        )}

        {/* Expand hint */}
        <View style={styles.expandHint}>
          <Text style={styles.expandHintText}>
            {expanded ? '▲ Hide SMS' : '▼ Show SMS'}
          </Text>
        </View>

        {/* Expanded: Raw SMS body */}
        {expanded && (
          <View style={styles.rawSmsContainer}>
            <Text style={styles.rawSmsLabel}>Raw SMS:</Text>
            <Text style={styles.rawSmsBody} selectable>
              {transaction.body}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  cardInner: {
    padding: 16,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  bankBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  bankBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 3,
  },
  typeIcon: {
    fontSize: 12,
    fontWeight: '700',
  },
  typeLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  amount: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  merchantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 6,
  },
  merchantIcon: {
    fontSize: 14,
  },
  merchantText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.75)',
    fontWeight: '500',
    flex: 1,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.45)',
    fontWeight: '500',
  },
  timeSeparator: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.25)',
  },
  timeText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.45)',
    fontWeight: '500',
  },
  senderText: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.3)',
    fontWeight: '400',
    maxWidth: 120,
  },
  unparsedBadge: {
    marginTop: 8,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  unparsedText: {
    fontSize: 11,
    color: '#f59e0b',
    fontWeight: '500',
  },
  expandHint: {
    marginTop: 10,
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  expandHintText: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.3)',
    fontWeight: '500',
    letterSpacing: 0.5,
  },
  rawSmsContainer: {
    marginTop: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 10,
    padding: 12,
  },
  rawSmsLabel: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.35)',
    fontWeight: '600',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  rawSmsBody: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    lineHeight: 18,
    fontFamily: 'monospace',
  },
});
