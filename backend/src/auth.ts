
import { Router, Request, Response } from "express";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import path from "node:path";
import { mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";

const router = Router();

const DATA_DIRECTORY = path.join(process.cwd(), "data");
mkdirSync(DATA_DIRECTORY, { recursive: true });

const database = new Database(
  path.join(DATA_DIRECTORY, "studioflow.db")
);

database.pragma("journal_mode = WAL");
database.pragma("foreign_keys = ON");

database.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

const JWT_SECRET =
  process.env.JWT_SECRET ||
  (process.env.NODE_ENV === "production"
    ? ""
    : "studioflow-local-development-secret-change-before-deployment");

if (!JWT_SECRET) {
  throw new Error(
    "JWT_SECRET is required when NODE_ENV is production."
  );
}

const COOKIE_NAME = "studioflow_token";
const SESSION_DURATION_SECONDS = 7 * 24 * 60 * 60;

type AuthTokenPayload = {
  userId: string;
  email: string;
};

type UserRecord = {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  created_at: string;
};

function cookieOptions() {
  const production = process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: production,
    sameSite: production ? "none" as const : "lax" as const,
    path: "/",
    maxAge: SESSION_DURATION_SECONDS * 1000,
  };
}

function getTokenFromCookie(req: Request): string | null {
  const cookieHeader = req.headers.cookie;

  if (!cookieHeader) {
    return null;
  }

  const cookies = cookieHeader.split(";");

  for (const cookie of cookies) {
    const separatorIndex = cookie.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    const name = cookie.slice(0, separatorIndex).trim();
    const value = cookie.slice(separatorIndex + 1).trim();

    if (name === COOKIE_NAME) {
      return decodeURIComponent(value);
    }
  }

  return null;
}

function createSession(user: {
  id: string;
  email: string;
}): string {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
    },
    JWT_SECRET,
    {
      expiresIn: SESSION_DURATION_SECONDS,
    }
  );
}

function getAuthenticatedUser(
  req: Request
): AuthTokenPayload | null {
  const token = getTokenFromCookie(req);

  if (!token) {
    return null;
  }

  try {
    const payload = jwt.verify(
      token,
      JWT_SECRET
    ) as AuthTokenPayload;

    if (
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string"
    ) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

// ------------------------------------
// Register
// POST /api/auth/register
// ------------------------------------

router.post("/register", async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body ?? {};

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 80
    ) {
      res.status(400).json({
        success: false,
        message: "Please enter a name between 1 and 80 characters.",
      });
      return;
    }

    if (
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      email.trim().length > 254
    ) {
      res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
      return;
    }

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128
    ) {
      res.status(400).json({
        success: false,
        message: "Password must contain between 8 and 128 characters.",
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = database
      .prepare("SELECT id FROM users WHERE email = ?")
      .get(normalizedEmail);

    if (existingUser) {
      res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const userId = randomUUID();
    const createdAt = new Date().toISOString();

    database
      .prepare(`
        INSERT INTO users (id, name, email, password_hash, created_at)
        VALUES (?, ?, ?, ?, ?)
      `)
      .run(
        userId,
        name.trim(),
        normalizedEmail,
        passwordHash,
        createdAt
      );

    // IMPORTANT:
    // Do not create a JWT or set an authentication cookie here.
    // The user must explicitly log in after registration.

    res.status(201).json({
      success: true,
      message: "Account created successfully. Please sign in.",
    });
  } catch (error) {
    console.error("Registration error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to create your account. Please try again.",
    });
  }
});

// ------------------------------------
// Login
// POST /api/auth/login
// ------------------------------------

router.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body ?? {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      res.status(400).json({
        success: false,
        message: "Please enter your email and password.",
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = database
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(normalizedEmail) as UserRecord | undefined;

    if (!user) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
      return;
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
      return;
    }

    const token = createSession({
      id: user.id,
      email: user.email,
    });

    res.cookie(COOKIE_NAME, token, cookieOptions());

    res.status(200).json({
      success: true,
      message: "Login successful.",
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          createdAt: user.created_at,
        },
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to log in. Please try again.",
    });
  }
});

// ------------------------------------
// Current user
// GET /api/auth/me
// ------------------------------------

router.get("/me", (req: Request, res: Response) => {
  const session = getAuthenticatedUser(req);

  if (!session) {
    res.status(401).json({
      success: false,
      message: "You are not logged in.",
    });
    return;
  }

  const user = database
    .prepare(`
      SELECT id, name, email, created_at
      FROM users
      WHERE id = ?
    `)
    .get(session.userId) as
      | {
          id: string;
          name: string;
          email: string;
          created_at: string;
        }
      | undefined;

  if (!user) {
    res.clearCookie(COOKIE_NAME, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite:
        process.env.NODE_ENV === "production" ? "none" : "lax",
      path: "/",
    });

    res.status(401).json({
      success: false,
      message: "This account no longer exists.",
    });
    return;
  }

  res.status(200).json({
    success: true,
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.created_at,
      },
    },
  });
});

// ------------------------------------
// Logout
// POST /api/auth/logout
// ------------------------------------

router.post("/logout", (_req: Request, res: Response) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite:
      process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
  });

  res.status(200).json({
    success: true,
    message: "You have been logged out.",
  });
});

export default router;