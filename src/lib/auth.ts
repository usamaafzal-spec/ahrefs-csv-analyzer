import jwt, { type JwtPayload } from "jsonwebtoken";
import type { NextRequest } from "next/server";

export const AUTH_COOKIE_NAME = "ahrefs_auth_token";
export const AUTH_TOKEN_MAX_AGE = 7 * 24 * 60 * 60;

export interface AuthUser {
  userId: string;
  email: string;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be set to a random value of at least 32 characters.");
  }
  return secret;
}

export function createAuthToken(user: AuthUser): string {
  return jwt.sign(user, getJwtSecret(), { expiresIn: "7d" });
}

export function verifyAuthToken(token: string | undefined | null): AuthUser | null {
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (typeof decoded === "string" || !decoded || typeof decoded !== "object") return null;
    const payload = decoded as JwtPayload;
    if (typeof payload.userId !== "string" || typeof payload.email !== "string") return null;
    return { userId: payload.userId, email: payload.email };
  } catch {
    return null;
  }
}

export function getAuthUserFromRequest(request: NextRequest): AuthUser | null {
  const authorization = request.headers.get("authorization");
  const bearerToken = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length).trim()
    : undefined;
  const token = bearerToken || request.cookies.get(AUTH_COOKIE_NAME)?.value;
  return verifyAuthToken(token);
}

export function authCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: AUTH_TOKEN_MAX_AGE,
  };
}
