import { Router } from "express";
import {
    createSupplier,
    getSupplierDetails,
    getSupplierLedger,
    getSupplierPurchases,
    listSuppliers,
    updateSupplier,
} from "../controllers/supplierController";
import { authenticate } from "../middleware/auth";
import { validate } from "../middleware/validate";
import {
    createSupplierSchema,
    supplierIdParamSchema,
    updateSupplierSchema,
} from "../validators/supplierValidators";

const router = Router();

router.get("/", authenticate, listSuppliers);
router.post("/", authenticate, validate(createSupplierSchema), createSupplier);
router.get(
	"/:supplierId",
	authenticate,
	validate(supplierIdParamSchema),
	getSupplierDetails
);
router.put(
	"/:supplierId",
	authenticate,
	validate(updateSupplierSchema),
	updateSupplier
);
router.get(
	"/:supplierId/ledger",
	authenticate,
	validate(supplierIdParamSchema),
	getSupplierLedger
);
router.get(
	"/:supplierId/purchases",
	authenticate,
	validate(supplierIdParamSchema),
	getSupplierPurchases
);

export const supplierRoutes = router;
