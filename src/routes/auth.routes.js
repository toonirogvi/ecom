import express from "express";
import {
  secureLogin,
  unlockUserController,
  handleFailedLoginController
} from "../controllers/auth.controller.js";

import { verifyAdminMiddleware } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/secure-login", secureLogin);
router.post("/failed-login", handleFailedLoginController);

/* 🔒 Protected admin route */
router.post(
  "/admin/unlock",
  verifyAdminMiddleware,
  unlockUserController
);

export default router;