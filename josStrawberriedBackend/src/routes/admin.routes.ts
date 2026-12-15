import { Router, Request, Response } from "express";
import { prisma } from "../lib/prisma";

const router = Router();

const recordAdminAction = async (
  adminId: string,
  action: string,
  details: string
) => {
  try {
    await prisma.adminLog.create({
      data: { adminId, action, details },
    });
  } catch (error) {
    console.error("Admin activity log error:", error);
  }
};

router.get("/activity-logs", async (_req: Request, res: Response) => {
  try {
    const logs = await prisma.adminLog.findMany({
      take: 100,
      orderBy: { createdAt: "desc" },
      include: {
        admin: {
          select: {
            fullName: true,
            email: true,
          },
        },
      },
    });

    return res.json({
      success: true,
      count: logs.length,
      data: logs,
    });
  } catch (error) {
    console.error("Admin activity logs error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not retrieve admin activity logs",
    });
  }
});


const dashboardHandler = async (_req: Request, res: Response) => {
  try {
    const [
      totalUsers,
      usersByRole,
      pendingMerchants,
      pendingTransporters,
      totalColdRooms,
      activeColdRooms,
      bookingsByStatus,
      transportRequestsByStatus,
      recentUsers,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.groupBy({
        by: ["role"],
        _count: { _all: true },
      }),
      prisma.merchantProfile.count({ where: { isApproved: false } }),
      prisma.transporterProfile.count({ where: { isApproved: false } }),
      prisma.coldRoom.count(),
      prisma.coldRoom.count({ where: { isActive: true } }),
      prisma.booking.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      prisma.transportRequest.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      prisma.user.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          fullName: true,
          role: true,
          createdAt: true,
        },
      }),
    ]);

    return res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          byRole: usersByRole,
        },
        approvals: {
          pendingMerchants,
          pendingTransporters,
        },
        coldRooms: {
          total: totalColdRooms,
          active: activeColdRooms,
        },
        bookings: bookingsByStatus,
        transportRequests: transportRequestsByStatus,
        recentUsers,
      },
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not retrieve dashboard statistics",
    });
  }
};

router.get("/dashboard", dashboardHandler);



// GET ALL USERS
router.get("/users", async (_req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        merchantProfile: {
          select: {
            id: true,
            businessName: true,
            businessAddress: true,
            isApproved: true,
          },
        },
        transporterProfile: {
          select: {
            id: true,
            businessName: true,
            businessAddress: true,
            isApproved: true,
          },
        },
      },
    });

    return res.json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    console.error("Admin users error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not retrieve users",
    });
  }
});

// APPROVE MERCHANT
router.patch(
  "/merchants/:merchantId/approve",
  async (req: Request, res: Response) => {
    try {
      const merchant = await prisma.merchantProfile.findUnique({
        where: { id: String(req.params.merchantId) },
      });

      if (!merchant) {
        return res.status(404).json({
          success: false,
          message: "Merchant not found",
        });
      }

      const updated = await prisma.merchantProfile.update({
        where: { id: merchant.id },
        data: { isApproved: true },
        select: {
          id: true,
          businessName: true,
          isApproved: true,
          userId: true,
        },
      });

      await recordAdminAction(
        req.auth!.userId,
        "MERCHANT_APPROVED",
        `Approved merchant ${updated.businessName} (${updated.id})`
      );

      return res.json({
        success: true,
        message: "Merchant approved successfully",
        data: updated,
      });
    } catch (error) {
      console.error("Merchant approval error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not approve merchant",
      });
    }
  }
);

// APPROVE TRANSPORTER
router.patch(
  "/transporters/:transporterId/approve",
  async (req: Request, res: Response) => {
    try {
      const transporter = await prisma.transporterProfile.findUnique({
        where: { id: String(req.params.transporterId) },
      });

      if (!transporter) {
        return res.status(404).json({
          success: false,
          message: "Transporter not found",
        });
      }

      const updated = await prisma.transporterProfile.update({
        where: { id: transporter.id },
        data: { isApproved: true },
        select: {
          id: true,
          businessName: true,
          isApproved: true,
          userId: true,
        },
      });

      await recordAdminAction(
        req.auth!.userId,
        "TRANSPORTER_APPROVED",
        `Approved transporter ${updated.businessName} (${updated.id})`
      );

      return res.json({
        success: true,
        message: "Transporter approved successfully",
        data: updated,
      });
    } catch (error) {
      console.error("Transporter approval error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not approve transporter",
      });
    }
  }
);

// ACTIVATE OR DEACTIVATE USER
router.patch(
  "/users/:userId/status",
  async (req: Request, res: Response) => {
    try {
      const { isActive } = req.body;

      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false",
        });
      }

      if (req.params.userId === req.auth?.userId && !isActive) {
        return res.status(400).json({
          success: false,
          message: "You cannot deactivate your own account",
        });
      }

      const user = await prisma.user.findUnique({
        where: { id: String(req.params.userId) },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      const updated = await prisma.user.update({
        where: { id: user.id },
        data: { isActive },
        select: {
          id: true,
          fullName: true,
          email: true,
          role: true,
          isActive: true,
        },
      });

      await recordAdminAction(
        req.auth!.userId,
        isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
        `${isActive ? "Activated" : "Deactivated"} user ${updated.fullName} (${updated.id})`
      );

      return res.json({
        success: true,
        message: `User ${isActive ? "activated" : "deactivated"} successfully`,
        data: updated,
      });
    } catch (error) {
      console.error("User status error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not update user status",
      });
    }
  }
);

export default router;
