import { Router, Request, Response } from "express";
import { Prisma, TransportStatus, UserRole } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import {
  authenticate,
  authorize,
  requireApprovedProvider,
} from "../middleware/auth.middleware";

const router = Router();
const customerRouter = Router();

const vehicleSchema = z.object({
  vehicleNumber: z.string().trim().min(2),
  vehicleType: z.string().trim().min(2),
  capacityKg: z.number().int().positive(),
  isRefrigerated: z.boolean().default(true),
});

const requestSchema = z.object({
  pickupLocation: z.string().trim().min(3),
  deliveryLocation: z.string().trim().min(3),
  quantityKg: z.number().int().positive(),
  pickupDate: z.coerce.date(),
}).refine((data) => data.pickupDate > new Date(), {
  message: "Pickup date must be in the future",
  path: ["pickupDate"],
});

// Transporter: register a vehicle.
router.post(
  "/vehicles",
  authenticate,
  authorize(UserRole.TRANSPORTER),
  requireApprovedProvider,
  async (req: Request, res: Response) => {
    const parsed = vehicleSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid vehicle details",
        errors: parsed.error.flatten(),
      });
    }

    try {
      const transporter = await prisma.transporterProfile.findUnique({
        where: { userId: req.auth!.userId },
        select: { id: true },
      });

      if (!transporter) {
        return res.status(404).json({
          success: false,
          message: "Transporter profile not found",
        });
      }

      const vehicle = await prisma.vehicle.create({
        data: {
          ...parsed.data,
          transporterId: transporter.id,
        },
      });

      return res.status(201).json({
        success: true,
        message: "Vehicle registered successfully",
        data: vehicle,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        return res.status(409).json({
          success: false,
          message: "Vehicle number is already registered",
        });
      }

      console.error("Vehicle registration error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not register vehicle",
      });
    }
  }
);

// Transporter: list own vehicles.
router.get(
  "/vehicles",
  authenticate,
  authorize(UserRole.TRANSPORTER),
  requireApprovedProvider,
  async (req: Request, res: Response) => {
    try {
      const vehicles = await prisma.vehicle.findMany({
        where: {
          transporter: { userId: req.auth!.userId },
        },
        orderBy: { createdAt: "desc" },
      });

      return res.json({
        success: true,
        count: vehicles.length,
        data: vehicles,
      });
    } catch (error) {
      console.error("Vehicle listing error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not retrieve vehicles",
      });
    }
  }
);

// Transporter: update vehicle availability.
router.patch(
  "/vehicles/:vehicleId/availability",
  authenticate,
  authorize(UserRole.TRANSPORTER),
  requireApprovedProvider,
  async (req: Request, res: Response) => {
    const parsed = z.object({
      isAvailable: z.boolean(),
    }).safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "isAvailable must be true or false",
      });
    }

    try {
      const result = await prisma.vehicle.updateMany({
        where: {
          id: String(req.params.vehicleId),
          transporter: { userId: req.auth!.userId },
        },
        data: { isAvailable: parsed.data.isAvailable },
      });

      if (result.count === 0) {
        return res.status(404).json({
          success: false,
          message: "Vehicle not found",
        });
      }

      return res.json({
        success: true,
        message: "Vehicle availability updated",
      });
    } catch (error) {
      console.error("Vehicle availability error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not update vehicle availability",
      });
    }
  }
);

// Customer: create a transport request.
customerRouter.post(
  "/transport-requests",
  authenticate,
  authorize(UserRole.CUSTOMER),
  async (req: Request, res: Response) => {
    const parsed = requestSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid transport request",
        errors: parsed.error.flatten(),
      });
    }

    try {
      const customer = await prisma.customerProfile.findUnique({
        where: { userId: req.auth!.userId },
        select: { id: true },
      });

      if (!customer) {
        return res.status(404).json({
          success: false,
          message: "Customer profile not found",
        });
      }

      const request = await prisma.transportRequest.create({
        data: {
          ...parsed.data,
          customerId: customer.id,
        },
      });

      return res.status(201).json({
        success: true,
        message: "Transport request submitted successfully",
        data: request,
      });
    } catch (error) {
      console.error("Transport request creation error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not submit transport request",
      });
    }
  }
);

// Customer: view own transport requests and delivery status.
customerRouter.get(
  "/transport-requests",
  authenticate,
  authorize(UserRole.CUSTOMER),
  async (req: Request, res: Response) => {
    try {
      const requests = await prisma.transportRequest.findMany({
        where: {
          customer: { userId: req.auth!.userId },
        },
        include: {
          delivery: {
            include: {
              vehicle: true,
              transporter: {
                select: { businessName: true },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return res.json({
        success: true,
        count: requests.length,
        data: requests,
      });
    } catch (error) {
      console.error("Customer transport requests error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not retrieve transport requests",
      });
    }
  }
);

// Transporter: view pending transport requests.
router.get(
  "/requests",
  authenticate,
  authorize(UserRole.TRANSPORTER),
  requireApprovedProvider,
  async (_req: Request, res: Response) => {
    try {
      const requests = await prisma.transportRequest.findMany({
        where: {
          status: TransportStatus.PENDING,
          delivery: null,
        },
        include: {
          customer: {
            select: {
              farmName: true,
              user: {
                select: {
                  fullName: true,
                  phone: true,
                },
              },
            },
          },
        },
        orderBy: { pickupDate: "asc" },
      });

      return res.json({
        success: true,
        count: requests.length,
        data: requests,
      });
    } catch (error) {
      console.error("Transport request listing error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not retrieve transport requests",
      });
    }
  }
);

// Transporter: accept a request using an available suitable vehicle.
router.post(
  "/requests/:requestId/accept",
  authenticate,
  authorize(UserRole.TRANSPORTER),
  requireApprovedProvider,
  async (req: Request, res: Response) => {
    const parsed = z.object({
      vehicleId: z.string().uuid(),
    }).safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "A valid vehicleId is required",
      });
    }

    try {
      const transporter = await prisma.transporterProfile.findUnique({
        where: { userId: req.auth!.userId },
        select: { id: true },
      });

      if (!transporter) {
        return res.status(404).json({
          success: false,
          message: "Transporter profile not found",
        });
      }

      const delivery = await prisma.$transaction(async (tx) => {
        const request = await tx.transportRequest.findUnique({
          where: { id: String(req.params.requestId) },
          include: {
            customer: {
              select: { userId: true },
            },
          },
        });

        if (!request || request.status !== TransportStatus.PENDING) {
          throw new Error("REQUEST_UNAVAILABLE");
        }

        const vehicle = await tx.vehicle.findFirst({
          where: {
            id: parsed.data.vehicleId,
            transporterId: transporter.id,
            isAvailable: true,
          },
        });

        if (!vehicle) {
          throw new Error("VEHICLE_UNAVAILABLE");
        }

        if (vehicle.capacityKg < request.quantityKg) {
          throw new Error("VEHICLE_CAPACITY_INSUFFICIENT");
        }

        if (!vehicle.isRefrigerated) {
          throw new Error("REFRIGERATED_VEHICLE_REQUIRED");
        }

        const claimed = await tx.transportRequest.updateMany({
          where: {
            id: request.id,
            status: TransportStatus.PENDING,
            delivery: null,
          },
          data: { status: TransportStatus.ACCEPTED },
        });

        if (claimed.count === 0) {
          throw new Error("REQUEST_UNAVAILABLE");
        }

        const created = await tx.delivery.create({
          data: {
            transportRequestId: request.id,
            transporterId: transporter.id,
            vehicleId: vehicle.id,
          },
          include: {
            vehicle: true,
            transportRequest: true,
          },
        });

        await tx.vehicle.update({
          where: { id: vehicle.id },
          data: { isAvailable: false },
        });

        return {
          ...created,
          customerUserId: request.customer.userId,
        };
      }, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });

      try {
        await prisma.notification.create({
          data: {
            userId: delivery.customerUserId,
            title: "Transporter assigned",
            message: "A transporter has accepted your transport request.",
          },
        });
      } catch (notificationError) {
        console.error("Transport notification error:", notificationError);
      }

      return res.status(201).json({
        success: true,
        message: "Transport request accepted",
        data: delivery,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";

      if (message === "REQUEST_UNAVAILABLE") {
        return res.status(409).json({
          success: false,
          message: "This transport request is no longer available",
        });
      }

      if (message === "VEHICLE_UNAVAILABLE") {
        return res.status(409).json({
          success: false,
          message: "Vehicle not found or unavailable",
        });
      }

      if (message === "VEHICLE_CAPACITY_INSUFFICIENT") {
        return res.status(400).json({
          success: false,
          message: "Vehicle capacity is below the requested quantity",
        });
      }

      if (message === "REFRIGERATED_VEHICLE_REQUIRED") {
        return res.status(400).json({
          success: false,
          message: "A refrigerated vehicle is required",
        });
      }

      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034"
      ) {
        return res.status(409).json({
          success: false,
          message: "Another transporter accepted this request. Refresh and try again",
        });
      }

      console.error("Transport acceptance error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not accept transport request",
      });
    }
  }
);

// Transporter: update delivery progress.
router.patch(
  "/deliveries/:deliveryId/status",
  authenticate,
  authorize(UserRole.TRANSPORTER),
  requireApprovedProvider,
  async (req: Request, res: Response) => {
    const parsed = z.object({
      status: z.enum(["PICKED_UP", "IN_TRANSIT", "DELIVERED"]),
      notes: z.string().max(1000).optional(),
    }).safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid delivery status",
        errors: parsed.error.flatten(),
      });
    }

    try {
      const result = await prisma.$transaction(async (tx) => {
        const delivery = await tx.delivery.findFirst({
          where: {
            id: String(req.params.deliveryId),
            transporter: { userId: req.auth!.userId },
          },
          include: { transportRequest: true },
        });

        if (!delivery) {
          throw new Error("DELIVERY_NOT_FOUND");
        }

        const allowed: Record<string, string[]> = {
          ACCEPTED: ["PICKED_UP"],
          PICKED_UP: ["IN_TRANSIT"],
          IN_TRANSIT: ["DELIVERED"],
        };

        if (!allowed[delivery.transportRequest.status]?.includes(parsed.data.status)) {
          throw new Error("INVALID_STATUS_TRANSITION");
        }

        const now = new Date();

        const updated = await tx.delivery.update({
          where: { id: delivery.id },
          data: {
            notes: parsed.data.notes,
            ...(parsed.data.status === "PICKED_UP" && { pickupTime: now }),
            ...(parsed.data.status === "DELIVERED" && { deliveryTime: now }),
          },
        });

        await tx.transportRequest.update({
          where: { id: delivery.transportRequestId },
          data: { status: parsed.data.status },
        });

        if (parsed.data.status === "DELIVERED") {
          await tx.vehicle.update({
            where: { id: delivery.vehicleId },
            data: { isAvailable: true },
          });
        }

        return updated;
      });

      return res.json({
        success: true,
        message: `Delivery updated to ${parsed.data.status}`,
        data: result,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";

      if (message === "DELIVERY_NOT_FOUND") {
        return res.status(404).json({
          success: false,
          message: "Delivery not found",
        });
      }

      if (message === "INVALID_STATUS_TRANSITION") {
        return res.status(409).json({
          success: false,
          message: "This delivery status transition is not allowed",
        });
      }

      console.error("Delivery status update error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not update delivery status",
      });
    }
  }
);

export { customerRouter as customerTransportRoutes };
export default router;
