import { Router } from "express";
import { authRoutes } from "./authRoutes";
import { productRoutes } from "./productRoutes";
import { supplierRoutes } from "./supplierRoutes";
import { customerRoutes } from "./customerRoutes";
import { routeRoutes } from "./routeRoutes";
import { purchaseRoutes } from "./purchaseRoutes";
import { billRoutes } from "./billRoutes";
import { paymentRoutes } from "./paymentRoutes";
import { expenseRoutes } from "./expenseRoutes";
import { reportRoutes } from "./reportRoutes";

const router = Router();

router.use("/auth", authRoutes);
router.use("/products", productRoutes);
router.use("/suppliers", supplierRoutes);
router.use("/customers", customerRoutes);
router.use("/routes", routeRoutes);
router.use("/purchases", purchaseRoutes);
router.use("/bills", billRoutes);
router.use("/collections", paymentRoutes);
router.use("/expenses", expenseRoutes);
router.use("/reports", reportRoutes);

export const routes = router;
