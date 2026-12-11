import { Router, type RequestHandler } from "express";
import { authenticate } from "../middlewares/authenticate";
import { loginRateLimit } from "../middlewares/loginRateLimit";
import * as authController from "../controllers/authController";
import { env } from "../config/env";

const router = Router();

export function loginMiddlewaresForEnvironment(
  nodeEnv: string,
  disableForLocalDevelopment = false,
): RequestHandler[] {
  return nodeEnv === "development" && disableForLocalDevelopment
    ? []
    : [loginRateLimit];
}

router.post("/register", authController.register);
// The development bypass requires an explicit local opt-in; production stays protected.
router.post(
  "/login",
  ...loginMiddlewaresForEnvironment(env.nodeEnv, env.disableLoginRateLimit),
  authController.login,
);
router.get("/me", authenticate, authController.me);

export default router;
