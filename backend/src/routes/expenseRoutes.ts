import { Router } from "express";
import { createExpense, listExpenses, updateExpense } from "../controllers/expenseController";
import { validate } from "../middleware/validate";
import { authenticate } from "../middleware/auth";
import { createExpenseSchema, updateExpenseSchema } from "../validators/expenseValidators";

const router = Router();

router.get("/", authenticate, listExpenses);
router.post("/", authenticate, validate(createExpenseSchema), createExpense);
router.put("/:id", authenticate, validate(updateExpenseSchema), updateExpense);

export const expenseRoutes = router;

