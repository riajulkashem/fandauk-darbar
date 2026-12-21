import type {
  BankDetails,
  CreatePaymentInput,
  DonationPurposeId,
  PaymentOrder,
  PaymentStatus,
} from './types';

/**
 * Mock payment backend (UI phase). Orders persist in localStorage so the
 * flow survives page navigation/reload exactly like the real backend
 * shape will: createPayment → gateway → verifyPayment by order id.
 * Phase 3 replaces these bodies with apiFetch calls — components and
 * pages do not change. No secrets anywhere near the frontend.
 */

const ORDERS_KEY = 'darbar-mock-orders';

export async function getDonationPurposes(): Promise<DonationPurposeId[]> {
  return ['orphanage', 'hafizi', 'alia', 'complex', 'mahfil', 'safar', 'general'];
}

export async function getBankDetails(): Promise<BankDetails> {
  return {
    bankName: {
      bn: '[ব্যাংকের নাম যাচাই প্রয়োজন]',
      en: '[Bank name to be verified]',
    },
    accountName: {
      bn: '[হিসাবের নাম যাচাই প্রয়োজন]',
      en: '[Account name to be verified]',
    },
    accountNo: '[0000 0000 0000]',
    branch: {
      bn: '[শাখা যাচাই প্রয়োজন]',
      en: '[Branch to be verified]',
    },
    verify: true,
  };
}

function readOrders(): Record<string, PaymentOrder> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(ORDERS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, PaymentOrder>) : {};
  } catch {
    return {};
  }
}

function writeOrder(order: PaymentOrder): void {
  if (typeof window === 'undefined') return;
  try {
    const orders = readOrders();
    orders[order.id] = order;
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  } catch {
    // storage unavailable (private mode) — flow degrades to in-memory only
  }
}

export async function createMockPayment(
  input: CreatePaymentInput,
): Promise<{ orderId: string }> {
  const orderId = `order-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  writeOrder({
    id: orderId,
    purpose: input.purpose,
    amount: input.amount,
    method: input.method,
    anonymous: input.anonymous,
    donorName: input.anonymous ? undefined : input.name || undefined,
    mobile: input.anonymous ? undefined : input.mobile || undefined,
    email: input.email || undefined,
    status: 'pending',
    createdAtISO: new Date().toISOString(),
  });
  return { orderId };
}

/** All locally-stored orders (donor-area history merges its successes). */
export function getStoredOrders(): PaymentOrder[] {
  return Object.values(readOrders());
}

export async function verifyMockPayment(
  orderId: string,
): Promise<PaymentOrder | null> {
  return readOrders()[orderId] ?? null;
}

export async function setMockPaymentOutcome(
  orderId: string,
  outcome: Exclude<PaymentStatus, 'pending'>,
): Promise<void> {
  const order = readOrders()[orderId];
  if (!order) return;
  writeOrder({
    ...order,
    status: outcome,
    receiptNo:
      outcome === 'success'
        ? `DRB-${new Date().getFullYear()}-${orderId.slice(-6).toUpperCase()}`
        : order.receiptNo,
  });
}
