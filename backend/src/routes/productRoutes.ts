import { Router } from "express";
import {
  createProduct,
  listProducts,
  getProductDetails,
  updateProduct,
  deactivateProduct,
  adjustProductStock,
  listGlobalMovements,
} from "../controllers/productController";
import { validate } from "../middleware/validate";
import { authenticate } from "../middleware/auth";
import {
  createProductSchema,
  updateProductSchema,
  adjustStockSchema,
} from "../validators/productValidators";

const router = Router();

// Global movements list
router.get("/movements", authenticate, listGlobalMovements);

// Product CRUD and listings
router.get("/", authenticate, listProducts);
router.post("/", authenticate, validate(createProductSchema), createProduct);
router.get("/:id", authenticate, getProductDetails);
router.put("/:id", authenticate, validate(updateProductSchema), updateProduct);
router.patch("/:id/deactivate", authenticate, deactivateProduct);

// Stock adjustment
router.post("/:id/adjust", authenticate, validate(adjustStockSchema), adjustProductStock);

export const productRoutes = router;
