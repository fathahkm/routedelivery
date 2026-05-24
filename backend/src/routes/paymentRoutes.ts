import { Router } from "express";
import {
  collectCustomerPayment,
  getCustomerPaymentHistory,
  getSupplierPaymentHistory,
  paySupplier,
} from "../controllers/paymentController";
import { validate } from "../middleware/validate";
import { authenticate } from "../middleware/auth";
import {
  collectCustomerPaymentSchema,
  paySupplierSchema,
  supplierPaymentHistorySchema,
} from "../validators/paymentValidators";

const router = Router();

// Customer payment collection and history logs
router.post(
  "/customers",
  authenticate,
  validate(collectCustomerPaymentSchema),
  collectCustomerPayment
);
router.get("/history", authenticate, getCustomerPaymentHistory);

// Supplier payment recording
router.post(
  "/suppliers",
  authenticate,
  validate(paySupplierSchema),
  paySupplier
);

router.get(
  "/suppliers/history",
  authenticate,
  validate(supplierPaymentHistorySchema),
  getSupplierPaymentHistory
);

export const paymentRoutes = router;
