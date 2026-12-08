import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import express from "express";
import { requireDatabase } from "../config/db.js";
import User from "../models/User.js";

const router = express.Router();
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const deriveKey = promisify(scrypt);

async function hashPassword(password) {
    const salt = randomBytes(16).toString("hex");
    const key = await deriveKey(password, salt, 64);
    return `${salt}:${key.toString("hex")}`;
}

async function matchesPassword(user, password) {
    if (!user.passwordHash) return user.password === password;
    const [salt, hex] = user.passwordHash.split(":");
    const stored = Buffer.from(hex, "hex");
    const key = await deriveKey(password, salt, 64);
    return stored.length === key.length && timingSafeEqual(stored, key);
}

router.post("/register", requireDatabase, async (req, res) => {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (name.length < 3) {
        return res.status(400).json({ message: "Name should be at least 3 characters." });
    }
    if (!emailRegex.test(email)) {
        return res.status(400).json({ message: "Enter a valid email address." });
    }
    if (password.length < 6) {
        return res.status(400).json({ message: "Password should be at least 6 characters." });
    }

    try {
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({ message: "Email already registered. Please login." });
        }

        const user = await User.create({ name, email, passwordHash: await hashPassword(password) });
        return res.status(201).json({
            message: "Registration successful",
            user: { email: user.email, name: user.name }
        });
    } catch {
        return res.status(500).json({ message: "Could not register right now." });
    }
});

router.post("/login", requireDatabase, async (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required." });
    }

    try {
        const user = await User.findOne({ email });
        if (!user || !(await matchesPassword(user, password))) {
            return res.status(401).json({ message: "Invalid credentials." });
        }

        if (!user.passwordHash) {
            await User.updateOne({ _id: user._id, password }, {
                $set: { passwordHash: await hashPassword(password) },
                $unset: { password: 1 }
            });
        }
        return res.json({
            message: "Login successful",
            token: randomBytes(32).toString("hex"),
            user: { email: user.email, name: user.name }
        });
    } catch {
        return res.status(500).json({ message: "Login service unavailable." });
    }
});

export default router;
