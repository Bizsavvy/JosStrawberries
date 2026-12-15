import { Router, Request, Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";

const router = Router();

const coldRoomSchema = z.object({
  name: z.string().min(2),
  address: z.string().min(3),
  description: z.string().optional(),
  capacityKg: z.number().int().positive(),
  pricePerKgPerDay: z.number().positive(),
});

async function getMerchantId(userId: string) {
  const merchant = await prisma.merchantProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  return merchant?.id;
}

// CREATE COLD ROOM
router.post("/cold-rooms", async (req: Request, res: Response) => {
  try {
    const parsed = coldRoomSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid cold-room details",
        errors: parsed.error.flatten(),
      });
    }

    const merchantId = await getMerchantId(req.auth!.userId);

    if (!merchantId) {
      return res.status(404).json({
        success: false,
        message: "Merchant profile not found",
      });
    }

    const coldRoom = await prisma.coldRoom.create({
      data: {
        ...parsed.data,
        merchantId,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Cold room created successfully",
      data: coldRoom,
    });
  } catch (error) {
    console.error("Create cold room error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not create cold room",
    });
  }
});

// GET MERCHANT COLD ROOMS
router.get("/cold-rooms", async (req: Request, res: Response) => {
  try {
    const merchantId = await getMerchantId(req.auth!.userId);

    if (!merchantId) {
      return res.status(404).json({
        success: false,
        message: "Merchant profile not found",
      });
    }

    const coldRooms = await prisma.coldRoom.findMany({
      where: { merchantId },
      include: {
        storageUnits: true,
        _count: {
          select: { bookings: true, devices: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json({
      success: true,
      count: coldRooms.length,
      data: coldRooms,
    });
  } catch (error) {
    console.error("Get cold rooms error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not retrieve cold rooms",
    });
  }
});

// UPDATE COLD ROOM
router.patch("/cold-rooms/:coldRoomId", async (req: Request, res: Response) => {
  try {
    const parsed = coldRoomSchema.partial().safeParse(req.body);

    if (!parsed.success || Object.keys(parsed.data ?? {}).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Provide valid cold-room details to update",
        errors: parsed.success ? undefined : parsed.error.flatten(),
      });
    }

    const merchantId = await getMerchantId(req.auth!.userId);

    const existing = await prisma.coldRoom.findFirst({
      where: {
        id: String(req.params.coldRoomId),
        merchantId,
      },
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Cold room not found",
      });
    }

    const updated = await prisma.coldRoom.update({
      where: { id: existing.id },
      data: parsed.data,
    });

    return res.json({
      success: true,
      message: "Cold room updated successfully",
      data: updated,
    });
  } catch (error) {
    console.error("Update cold room error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not update cold room",
    });
  }
});

// ACTIVATE OR DEACTIVATE COLD ROOM
router.patch(
  "/cold-rooms/:coldRoomId/status",
  async (req: Request, res: Response) => {
    try {
      const { isActive } = req.body;

      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be true or false",
        });
      }

      const merchantId = await getMerchantId(req.auth!.userId);

      const existing = await prisma.coldRoom.findFirst({
        where: {
          id: String(req.params.coldRoomId),
          merchantId,
        },
      });

      if (!existing) {
        return res.status(404).json({
          success: false,
          message: "Cold room not found",
        });
      }

      const updated = await prisma.coldRoom.update({
        where: { id: existing.id },
        data: { isActive },
      });

      return res.json({
        success: true,
        message: `Cold room ${isActive ? "activated" : "deactivated"} successfully`,
        data: updated,
      });
    } catch (error) {
      console.error("Cold room status error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not update cold room status",
      });
    }
  }
);

export default router;
