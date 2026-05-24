import { Router } from "express";
import {
  getDashboardSummary,
  getSalesReport,
  getCollectionReport,
  getDueReport,
  getStockReport,
  getExpenseReport,
  getProfitEstimate
} from "../controllers/reportController";
import { authenticate } from "../middleware/auth";

const router = Router();

router.get("/dashboard", authenticate, getDashboardSummary);
router.get("/sales", authenticate, getSalesReport);
router.get("/collections", authenticate, getCollectionReport);
router.get("/dues", authenticate, getDueReport);
router.get("/stock", authenticate, getStockReport);
router.get("/expenses", authenticate, getExpenseReport);
router.get("/profit-estimate", authenticate, getProfitEstimate);

export const reportRoutes = router;

