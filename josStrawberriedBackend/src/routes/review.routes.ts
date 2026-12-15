import { Router, Request, Response } from "express";
import { BookingStatus, UserRole } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { authenticate, authorize } from "../middleware/auth.middleware";

const router = Router();

const reviewSchema = z.object({
  coldRoomId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional(),
});

// Public: view reviews and average rating for a cold room.
router.get("/cold-rooms/:coldRoomId/reviews", async (req: Request, res: Response) => {
  try {
    const coldRoomId = String(req.params.coldRoomId);

    const [reviews, aggregate] = await Promise.all([
      prisma.review.findMany({
        where: { coldRoomId },
        include: {
          customer: {
            select: {
              farmName: true,
              user: { select: { fullName: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.review.aggregate({
        where: { coldRoomId },
        _avg: { rating: true },
        _count: { _all: true },
      }),
    ]);

    return res.json({
      success: true,
      data: {
        averageRating: aggregate._avg.rating ?? 0,
        totalReviews: aggregate._count._all,
        reviews,
      },
    });
  } catch (error) {
    console.error("Review listing error:", error);
    return res.status(500).json({
      success: false,
      message: "Could not retrieve reviews",
    });
  }
});

// Customer: submit a review after completing a booking.
router.post(
  "/customer/reviews",
  authenticate,
  authorize(UserRole.CUSTOMER),
  async (req: Request, res: Response) => {
    const parsed = reviewSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid review details",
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

      const completedBooking = await prisma.booking.findFirst({
        where: {
          customerId: customer.id,
          coldRoomId: parsed.data.coldRoomId,
          status: BookingStatus.COMPLETED,
        },
        select: { id: true },
      });

      if (!completedBooking) {
        return res.status(403).json({
          success: false,
          message: "You can only review a cold room after completing a booking there",
        });
      }

      const existingReview = await prisma.review.findUnique({
        where: {
          customerId_coldRoomId: {
            customerId: customer.id,
            coldRoomId: parsed.data.coldRoomId,
          },
        },
      });

      if (existingReview) {
        return res.status(409).json({
          success: false,
          message: "You have already reviewed this cold room",
        });
      }

      const review = await prisma.review.create({
        data: {
          customerId: customer.id,
          coldRoomId: parsed.data.coldRoomId,
          rating: parsed.data.rating,
          comment: parsed.data.comment,
        },
      });

      return res.status(201).json({
        success: true,
        message: "Review submitted successfully",
        data: review,
      });
    } catch (error) {
      console.error("Review creation error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not submit review",
      });
    }
  }
);

// Customer: view their submitted reviews.
router.get(
  "/customer/reviews",
  authenticate,
  authorize(UserRole.CUSTOMER),
  async (req: Request, res: Response) => {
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

      const reviews = await prisma.review.findMany({
        where: { customerId: customer.id },
        include: {
          coldRoom: {
            select: { id: true, name: true, address: true },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return res.json({
        success: true,
        count: reviews.length,
        data: reviews,
      });
    } catch (error) {
      console.error("Customer reviews error:", error);
      return res.status(500).json({
        success: false,
        message: "Could not retrieve your reviews",
      });
    }
  }
);

export default router;
