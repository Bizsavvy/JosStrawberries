import express from "express";
import cors from "cors";
import { UserRole } from "@prisma/client";
import authRoutes from "./routes/auth.routes";
import notificationRoutes from "./routes/notification.routes";
import bookingRoutes from "./routes/booking.routes";
import reviewRoutes from "./routes/review.routes";
import adminRoutes from "./routes/admin.routes";
import merchantRoutes from "./routes/merchant.routes";
import transporterRoutes, { customerTransportRoutes } from "./routes/transporter.routes";
import {
  authenticate,
  authorize,
  requireApprovedProvider,
} from "./middleware/auth.middleware";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "JOS Strawberries API is running",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api", bookingRoutes);
app.use("/api", reviewRoutes);

app.get("/api/protected", authenticate, (req, res) => {
  res.json({
    success: true,
    message: "Authentication successful",
    user: req.auth,
  });
});

app.get(
  "/api/admin/test",
  authenticate,
  authorize(UserRole.ADMIN),
  (_req, res) => {
    res.json({
      success: true,
      message: "Admin access granted",
    });
  }
);

app.use(
  "/api/admin",
  authenticate,
  authorize(UserRole.ADMIN),
  adminRoutes
);

app.use("/api/customer", customerTransportRoutes);

app.use(
  "/api/transporter",
  authenticate,
  authorize(UserRole.TRANSPORTER),
  requireApprovedProvider,
  transporterRoutes
);

app.use(
  "/api/merchant",
  authenticate,
  authorize(UserRole.MERCHANT),
  requireApprovedProvider,
  merchantRoutes
);

export default app;
