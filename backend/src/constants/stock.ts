export const StockMovementType = {
  PURCHASE: "PURCHASE",
  SALE: "SALE",
  DAMAGE: "DAMAGE",
  ADJUSTMENT: "ADJUSTMENT",
} as const;

export type StockMovementTypeValue =
  (typeof StockMovementType)[keyof typeof StockMovementType];
