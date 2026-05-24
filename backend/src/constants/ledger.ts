export const CustomerLedgerTransactionType = {
  BILL: "BILL",
  PAYMENT: "PAYMENT",
} as const;

export const SupplierLedgerTransactionType = {
  PURCHASE: "PURCHASE",
  PAYMENT: "PAYMENT",
} as const;

export type CustomerLedgerTransaction =
  (typeof CustomerLedgerTransactionType)[keyof typeof CustomerLedgerTransactionType];

export type SupplierLedgerTransaction =
  (typeof SupplierLedgerTransactionType)[keyof typeof SupplierLedgerTransactionType];
