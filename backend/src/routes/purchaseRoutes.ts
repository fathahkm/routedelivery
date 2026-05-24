import { Router } from "express";
import { createPurchase, getPurchaseDetails, listPurchases } from "../controllers/purchaseController";
import { authenticate } from "../middleware/auth";
import { validate } from "../middleware/validate";
import {
    createPurchaseSchema,
    purchaseIdParamSchema,
    purchaseListQuerySchema,
} from "../validators/purchaseValidators";

const router = Router();

router.get("/", authenticate, validate(purchaseListQuerySchema), listPurchases);
router.post("/", authenticate, validate(createPurchaseSchema), createPurchase);
router.get(
	"/:purchaseId",
	authenticate,
	validate(purchaseIdParamSchema),
	getPurchaseDetails
);

export const purchaseRoutes = router;
