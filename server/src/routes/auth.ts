import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User";
import { ENV } from "../config/env";
import { requireAuth, type AuthRequest } from "../middleware/auth";

const router = Router();

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function signToken(userId: string): string {
  return jwt.sign({ userId }, ENV.JWT_SECRET, { expiresIn: "14d" });
}

function serializeUser(u: InstanceType<typeof User>) {
  return {
    id: u._id.toString(),
    name: u.name,
    handle: `@${u.handle}`,
    email: u.email,
    bio: u.bio,
    city: u.city,
    initials: u.initials,
    savedGemIds: u.savedGemIds,
    upvotedGemIds: u.upvotedGemIds,
  };
}

router.post("/register", async (req, res) => {
  try {
    const { name, handle, email, password, city, bio } = req.body ?? {};
    if (!name || !email || !password) {
      res.status(400).json({ error: "Name, email, and password are required" });
      return;
    }
    if (String(password).length < 6) {
      res.status(400).json({ error: "Password must be at least 6 characters" });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const rawHandle = String(handle || name)
      .trim()
      .toLowerCase()
      .replace(/^@+/, "")
      .replace(/[^a-z0-9._-]/g, "");
    const cleanHandle = rawHandle.length >= 2 ? rawHandle.slice(0, 30) : `user${Date.now()}`;

    const existing = await User.findOne({
      $or: [{ email: cleanEmail }, { handle: cleanHandle }],
    });
    if (existing) {
      res.status(409).json({
        error:
          existing.email === cleanEmail
            ? "Email is already registered"
            : "Handle is already taken",
      });
      return;
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      name: String(name).trim(),
      handle: cleanHandle,
      email: cleanEmail,
      passwordHash,
      city: city ? String(city).trim() : "Surat",
      bio: bio ? String(bio).trim() : undefined,
      initials: makeInitials(String(name)),
    });

    const token = signToken(user._id.toString());
    res.status(201).json({ token, user: serializeUser(user) });
  } catch (err) {
    console.error("[auth/register]", err);
    res.status(500).json({ error: "Registration failed" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }

    const user = await User.findOne({
      email: String(email).trim().toLowerCase(),
    });
    if (!user) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const valid = await bcrypt.compare(String(password), user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const token = signToken(user._id.toString());
    res.json({ token, user: serializeUser(user) });
  } catch (err) {
    console.error("[auth/login]", err);
    res.status(500).json({ error: "Login failed" });
  }
});

router.get("/me", requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json({ user: serializeUser(user) });
  } catch (err) {
    console.error("[auth/me]", err);
    res.status(500).json({ error: "Failed to load profile" });
  }
});

router.patch("/me", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { name, bio, city } = req.body ?? {};
    const updates: Record<string, string> = {};
    if (typeof name === "string" && name.trim()) {
      updates.name = name.trim().slice(0, 60);
      updates.initials = makeInitials(updates.name);
    }
    if (typeof bio === "string") updates.bio = bio.trim().slice(0, 200);
    if (typeof city === "string" && city.trim()) updates.city = city.trim();

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: updates },
      { new: true }
    );
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json({ user: serializeUser(user) });
  } catch (err) {
    console.error("[auth/me PATCH]", err);
    res.status(500).json({ error: "Failed to update profile" });
  }
});

export default router;
