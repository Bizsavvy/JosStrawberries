import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../lib/prisma";

const router = Router();

const registerSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  phone: z.string().optional(),
  role: z.enum(["CUSTOMER", "MERCHANT", "TRANSPORTER"]).default("CUSTOMER"),
  businessName: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function createToken(user: { id: string; role: string }) {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    { sub: user.id, role: user.role },
    secret,
    { expiresIn: "7d" }
  );
}

// REGISTER
router.post("/register", async (req: Request, res: Response) => {
  try {
    const parsed = registerSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid registration details",
        errors: parsed.error.flatten(),
      });
    }

    const data = parsed.data;
    const email = data.email.toLowerCase().trim();

    if (data.role === "MERCHANT" && !data.businessName?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Business name is required for merchants",
      });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(data.password, 12);

    const profile =
      data.role === "CUSTOMER"
        ? { customerProfile: { create: {} } }
        : data.role === "MERCHANT"
          ? {
              merchantProfile: {
                create: { businessName: data.businessName!.trim() },
              },
            }
          : {
              transporterProfile: {
                create: {
                  businessName: data.businessName?.trim() || null,
                },
              },
            };

    const user = await prisma.user.create({
      data: {
        fullName: data.fullName.trim(),
        email,
        password: hashedPassword,
        phone: data.phone?.trim() || null,
        role: data.role,
        ...profile,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    const token = createToken(user);

    return res.status(201).json({
      success: true,
      message: "Registration successful",
      data: { user, token },
    });
  } catch (error) {
    console.error("Registration error:", error);
    return res.status(500).json({
      success: false,
      message: "Registration failed",
    });
  }
});

// LOGIN
router.post("/login", async (req: Request, res: Response) => {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid login details",
        errors: parsed.error.flatten(),
      });
    }

    const email = parsed.data.email.toLowerCase().trim();

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user || !(await bcrypt.compare(parsed.data.password, user.password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive",
      });
    }

    const token = createToken(user);
    const { password: _password, ...safeUser } = user;

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: { user: safeUser, token },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      success: false,
      message: "Login failed",
    });
  }
});

export default router;
