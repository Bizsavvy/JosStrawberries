import { Router } from "express";
import { prisma } from "../lib/prisma";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate);

// Get logged-in user's notifications
router.get("/", async (req, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.auth!.userId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    res.json({ success: true, data: notifications });
  } catch {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve notifications",
    });
  }
});

// Get unread notification count
router.get("/unread-count", async (req, res) => {
  try {
    const count = await prisma.notification.count({
      where: {
        userId: req.auth!.userId,
        isRead: false,
      },
    });

    res.json({ success: true, data: { unreadCount: count } });
  } catch {
    res.status(500).json({
      success: false,
      message: "Failed to retrieve unread count",
    });
  }
});

// Mark one notification as read
router.patch("/:notificationId/read", async (req, res) => {
  try {
    const result = await prisma.notification.updateMany({
      where: {
        id: req.params.notificationId,
        userId: req.auth!.userId,
      },
      data: { isRead: true },
    });

    if (result.count === 0) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    res.json({ success: true, message: "Notification marked as read" });
  } catch {
    res.status(500).json({
      success: false,
      message: "Failed to update notification",
    });
  }
});

// Mark all notifications as read
router.patch("/read-all", async (req, res) => {
  try {
    await prisma.notification.updateMany({
      where: {
        userId: req.auth!.userId,
        isRead: false,
      },
      data: { isRead: true },
    });

    res.json({ success: true, message: "All notifications marked as read" });
  } catch {
    res.status(500).json({
      success: false,
      message: "Failed to update notifications",
    });
  }
});

export default router;
