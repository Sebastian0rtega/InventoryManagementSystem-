import { Router } from "express";
import { authenticate } from "../middlewares/authenticate";
import { authorize } from "../middlewares/authorize";
import { validar } from "../middlewares/validate";
import { ROLES } from "../services/authService";
import { dashboardQuerySchema } from "../validators/dashboard";
import * as dashboardController from "../controllers/dashboardController";

const router = Router();

// Todas las rutas del dashboard requieren autenticación.
router.use(authenticate);

router.get(
  "/summary",
  authorize(ROLES.ADMIN, ROLES.SELLER, ROLES.WAREHOUSE),
  validar(dashboardQuerySchema, "query"),
  dashboardController.summary,
);

router.get(
  "/export",
  authorize(ROLES.ADMIN, ROLES.SELLER, ROLES.WAREHOUSE),
  validar(dashboardQuerySchema, "query"),
  dashboardController.exportExcel,
);

export default router;
