import { Router } from "express";
import {
  createCustomer,
  listCustomers,
  updateCustomer,
  getCustomerDetails,
  getCustomerLedger,
} from "../controllers/customerController";
import { validate } from "../middleware/validate";
import { authenticate } from "../middleware/auth";
import {
  createCustomerSchema,
  updateCustomerSchema,
} from "../validators/customerValidators";

const router = Router();

router.get("/", authenticate, listCustomers);
router.post("/", authenticate, validate(createCustomerSchema), createCustomer);
router.get("/:id", authenticate, getCustomerDetails);
router.put("/:id", authenticate, validate(updateCustomerSchema), updateCustomer);
router.get("/:id/ledger", authenticate, getCustomerLedger);

export const customerRoutes = router;
