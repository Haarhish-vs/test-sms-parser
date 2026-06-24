/**
 * SMS Parser Utility
 *
 * Filters and parses bank/UPI transaction SMS messages from the device inbox.
 * Supports major Indian banks and UPI services.
 */

// ─── Types ──────────────────────────────────────────────────────────────────

export interface RawSms {
  id: string;
  address: string;
  body: string;
  date: number;
  type: number; // 1 = inbox, 2 = sent
}

export interface ParsedTransaction {
  id: string;
  sender: string;
  body: string;
  amount: number | null;
  transactionType: 'DEBIT' | 'CREDIT' | 'UNKNOWN';
  merchant: string | null;
  date: Date;
  isParsed: boolean;
}

// ─── Bank & UPI Sender Patterns ─────────────────────────────────────────────

const FINANCIAL_SENDER_PATTERNS: RegExp[] = [
  // Major Indian Banks
  /SBI/i,
  /HDFC/i,
  /ICICI/i,
  /AXIS/i,
  /KOTAK/i,
  /BOB/i,        // Bank of Baroda
  /PNB/i,        // Punjab National Bank
  /CANARA/i,
  /UNION/i,
  /IDBI/i,
  /YESBNK/i,
  /INDBNK/i,     // IndusInd Bank
  /FEDERL/i,     // Federal Bank
  /RBLBNK/i,
  /CITIBN/i,
  /HSBCBK/i,
  /SCBANK/i,     // Standard Chartered
  /AMEX/i,

  // UPI Services
  /UPI/i,
  /GPAY/i,
  /PHONEPE/i,
  /PAYTM/i,
  /RAZORPAY/i,
  /BHARATPE/i,
  /CRED/i,
  /MOBIKWIK/i,
  /FREECHARGE/i,
  /AMAZONPAY/i,
  /JUPITERBNK/i,
  /FIBNK/i,

  // Common SMS sender patterns for Indian banks (e.g., XX-SBIBNK, VD-HDFCBK)
  /[A-Z]{2}-[A-Z]{3,10}/i,
];

// Words in SMS body that strongly suggest it's a financial message
const FINANCIAL_BODY_KEYWORDS: RegExp[] = [
  /debited/i,
  /credited/i,
  /withdrawn/i,
  /deposited/i,
  /transfer/i,
  /payment/i,
  /transaction/i,
  /a\/c/i,
  /acct/i,
  /account/i,
  /bal(?:ance)?[\s.:]/i,
  /avl\.?\s*bal/i,
  /UPI/i,
  /NEFT/i,
  /IMPS/i,
  /RTGS/i,
  /ATM/i,
  /INR/i,
  /(?:Rs\.?|₹)\s*[\d,]+/i,
];

// ─── Amount Extraction ──────────────────────────────────────────────────────

const AMOUNT_PATTERNS: RegExp[] = [
  /(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d{1,2})?)/i,
  /(?:amount|amt)[\s:]*(?:Rs\.?|INR|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i,
  /(?:debited|credited|spent|received|paid|withdrawn|deposited)\s+(?:by|with|for|of)?\s*(?:Rs\.?|INR|₹)?\s*([\d,]+(?:\.\d{1,2})?)/i,
  /([\d,]+(?:\.\d{1,2})?)\s*(?:has been|is)\s+(?:debited|credited)/i,
];

// ─── Debit / Credit Detection ───────────────────────────────────────────────

const DEBIT_PATTERNS: RegExp[] = [
  /debit/i,
  /debited/i,
  /spent/i,
  /paid/i,
  /sent/i,
  /withdrawn/i,
  /purchase/i,
  /payment\s+of/i,
  /charged/i,
  /auto[\s-]?pay/i,
  /emi/i,
  /txn\s+at/i,
];

const CREDIT_PATTERNS: RegExp[] = [
  /credit/i,
  /credited/i,
  /received/i,
  /deposited/i,
  /refund/i,
  /cashback/i,
  /reversed/i,
  /added/i,
  /salary/i,
];

// ─── Merchant Extraction ────────────────────────────────────────────────────

const MERCHANT_PATTERNS: RegExp[] = [
  /(?:at|to|towards|for|@)\s+([A-Za-z0-9][A-Za-z0-9\s&'.@-]{2,40})(?:\s+(?:on|ref|txn|upi|via|through)|\.|$)/i,
  /VPA\s+([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+)/i,
  /UPI(?:\s*[-:])\s*([A-Za-z0-9][A-Za-z0-9\s&'.@-]{2,30})/i,
  /merchant[\s:]+([A-Za-z0-9][A-Za-z0-9\s&'.@-]{2,30})/i,
];

// ─── Core Functions ─────────────────────────────────────────────────────────

/**
 * Check if an SMS is likely a financial transaction message
 */
export function isFinancialSms(sms: RawSms): boolean {
  const { address, body } = sms;

  // Check sender against known financial sender patterns
  const isBankSender = FINANCIAL_SENDER_PATTERNS.some((pattern) =>
    pattern.test(address)
  );

  // Check body for financial keywords
  const hasFinancialKeywords = FINANCIAL_BODY_KEYWORDS.some((pattern) =>
    pattern.test(body)
  );

  // Must match sender AND have financial keywords in body
  // OR have very strong financial keywords even without known sender
  if (isBankSender && hasFinancialKeywords) {
    return true;
  }

  // Check for strong indicators: amount pattern + debit/credit keyword
  const hasAmount = AMOUNT_PATTERNS.some((p) => p.test(body));
  const hasDebitCredit = [...DEBIT_PATTERNS, ...CREDIT_PATTERNS].some((p) =>
    p.test(body)
  );

  if (hasAmount && hasDebitCredit) {
    return true;
  }

  return false;
}

/**
 * Extract the transaction amount from SMS body
 */
export function extractAmount(body: string): number | null {
  for (const pattern of AMOUNT_PATTERNS) {
    const match = body.match(pattern);
    if (match && match[1]) {
      const cleaned = match[1].replace(/,/g, '');
      const amount = parseFloat(cleaned);
      if (!isNaN(amount) && amount > 0 && amount < 100_000_000) {
        console.log(`[SMS Parser] Extracted amount: ${amount}`);
        return amount;
      }
    }
  }
  return null;
}

/**
 * Determine if the transaction is a debit or credit
 */
export function detectTransactionType(
  body: string
): 'DEBIT' | 'CREDIT' | 'UNKNOWN' {
  const debitScore = DEBIT_PATTERNS.reduce(
    (score, pattern) => score + (pattern.test(body) ? 1 : 0),
    0
  );

  const creditScore = CREDIT_PATTERNS.reduce(
    (score, pattern) => score + (pattern.test(body) ? 1 : 0),
    0
  );

  if (debitScore > creditScore) return 'DEBIT';
  if (creditScore > debitScore) return 'CREDIT';
  return 'UNKNOWN';
}

/**
 * Extract merchant name from SMS body
 */
export function extractMerchant(body: string): string | null {
  for (const pattern of MERCHANT_PATTERNS) {
    const match = body.match(pattern);
    if (match && match[1]) {
      const merchant = match[1]
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/[.\s]+$/, '');

      // Filter out common false positives
      const falsePositives = [
        'your',
        'the',
        'a/c',
        'acct',
        'account',
        'bank',
        'inr',
        'rs',
        'upi',
        'ref',
        'txn',
      ];
      if (
        merchant.length > 2 &&
        !falsePositives.includes(merchant.toLowerCase())
      ) {
        console.log(`[SMS Parser] Extracted merchant: ${merchant}`);
        return merchant;
      }
    }
  }
  return null;
}

/**
 * Parse a single SMS message into a structured transaction
 */
export function parseSms(sms: RawSms): ParsedTransaction {
  console.log(
    `[SMS Parser] Parsing SMS from ${sms.address}: ${sms.body.substring(0, 80)}...`
  );

  const amount = extractAmount(sms.body);
  const transactionType = detectTransactionType(sms.body);
  const merchant = extractMerchant(sms.body);
  const isParsed = amount !== null || transactionType !== 'UNKNOWN';

  return {
    id: sms.id,
    sender: sms.address,
    body: sms.body,
    amount,
    transactionType,
    merchant,
    date: new Date(sms.date),
    isParsed,
  };
}

/**
 * Filter and parse all financial SMS from a list of raw messages
 */
export function parseAllTransactions(smsList: RawSms[]): ParsedTransaction[] {
  console.log(`[SMS Parser] Processing ${smsList.length} total SMS messages...`);

  const financialSms = smsList.filter(isFinancialSms);
  console.log(
    `[SMS Parser] Found ${financialSms.length} financial SMS out of ${smsList.length} total`
  );

  const transactions = financialSms.map(parseSms);

  // Sort by date descending (newest first)
  transactions.sort((a, b) => b.date.getTime() - a.date.getTime());

  console.log(
    `[SMS Parser] Parsed ${transactions.filter((t) => t.isParsed).length} transactions successfully`
  );

  return transactions;
}
