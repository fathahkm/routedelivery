export const PaymentStatus = {
  PAID: "PAID",
  PARTIAL: "PARTIAL",
  DUE: "DUE",
} as const;

export type PaymentStatusType = (typeof PaymentStatus)[keyof typeof PaymentStatus];
