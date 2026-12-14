import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/mongodb";
import { createAuthToken, authCookieOptions, AUTH_COOKIE_NAME } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";
import type { UserDoc } from "@/lib/collections";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const parsed = loginSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ message: "Enter a valid email and password." }, { status: 400 });
    }

    const db = await getDb();
    const user = await db.collection<UserDoc>("users").findOne({
      email: parsed.data.email.toLowerCase(),
    });

    // Support older accounts that used the previous `password` field name.
    const storedHash = user?.passwordHash || (user as (UserDoc & { password?: string }) | null)?.password;
    if (!user || !storedHash || !(await bcrypt.compare(parsed.data.password, storedHash))) {
      return NextResponse.json({ message: "Invalid email or password." }, { status: 401 });
    }

    const token = createAuthToken({ userId: user._id!.toString(), email: user.email });
    const response = NextResponse.json({
      message: "Login successful.",
      token,
      user: { name: user.name, email: user.email },
    });
    // The assignment asks for localStorage; the HttpOnly cookie also protects server pages and APIs.
    response.cookies.set(AUTH_COOKIE_NAME, token, authCookieOptions());
    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ message: "Login failed. Please try again." }, { status: 500 });
  }
}
