import { Router } from "express";
import {
  createRoute,
  listRoutes,
  updateRoute,
  getRouteDetails,
} from "../controllers/routeController";
import { validate } from "../middleware/validate";
import { authenticate } from "../middleware/auth";
import {
  createRouteSchema,
  updateRouteSchema,
} from "../validators/routeValidators";

const router = Router();

router.get("/", authenticate, listRoutes);
router.post("/", authenticate, validate(createRouteSchema), createRoute);
router.get("/:id", authenticate, getRouteDetails);
router.put("/:id", authenticate, validate(updateRouteSchema), updateRoute);

export const routeRoutes = router;
