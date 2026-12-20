import { Router } from "express";
import { authenticate } from "../middlewares/authenticate";
import { authorize } from "../middlewares/authorize";
import { ROLES } from "../services/authService";
import * as storeController from "../controllers/storeController";

const router = Router();

// Todas las rutas de tiendas requieren autenticación.
router.use(authenticate);

router.get(
  "/",
  authorize(ROLES.ADMIN, ROLES.SELLER, ROLES.WAREHOUSE),
  storeController.list,
);
router.get(
  "/:id",
  authorize(ROLES.ADMIN, ROLES.SELLER, ROLES.WAREHOUSE),
  storeController.get,
);

export default router;
