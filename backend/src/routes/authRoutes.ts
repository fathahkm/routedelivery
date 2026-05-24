import { Router } from "express";
import { login } from "../controllers/authController";
import { createUser } from "../controllers/userController";
import { validate } from "../middleware/validate";
import { authenticate } from "../middleware/auth";
import { authorize } from "../middleware/roles";
import { Roles } from "../constants/roles";
import { loginSchema, createUserSchema } from "../validators/authValidators";

const router = Router();

router.post("/login", validate(loginSchema), login);
router.post(
  "/users",
  authenticate,
  authorize(Roles.ADMIN),
  validate(createUserSchema),
  createUser
);

export const authRoutes = router;
