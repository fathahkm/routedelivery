import { Router } from "express";
import {
  createBill,
  getBills,
  getBillDetails,
  generateBillNumber,
} from "../controllers/billController";
import { validate } from "../middleware/validate";
import { authenticate } from "../middleware/auth";
import { createBillSchema } from "../validators/billValidators";

const router = Router();

// Retrieve listing (requires authentication)
router.get("/", authenticate, getBills);

// Preview next sequential invoice number (requires authentication)
router.get("/next-number", authenticate, generateBillNumber);

// Retrieve individual invoice profile (requires authentication)
router.get("/:id", authenticate, getBillDetails);

// Submit new invoice (requires authentication & body validation)
router.post("/", authenticate, validate(createBillSchema), createBill);

export const billRoutes = router;
