import express from "express";
import {
  getMyNotifications,
  markAllMyNotificationsAsRead,
  markMyNotificationAsRead,
} from "../controllers/notificationController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/", getMyNotifications);
router.patch("/read-all", markAllMyNotificationsAsRead);
router.patch("/:id/read", markMyNotificationAsRead);

export default router;
