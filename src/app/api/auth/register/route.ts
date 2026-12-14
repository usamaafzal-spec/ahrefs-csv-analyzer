import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/mongodb";
import { registerSchema } from "@/lib/validators";
import type { UserDoc } from "@/lib/collections";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const parsed = registerSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ message: parsed.error.issues[0]?.message || "Please check your details." }, { status: 400 });
    }

    const db = await getDb();
    const users = db.collection<UserDoc>("users");
    await users.createIndex({ email: 1 }, { unique: true });

    const email = parsed.data.email.toLowerCase();
    const existingUser = await users.findOne({ email });
    if (existingUser) {
      return NextResponse.json({ message: "This email is already registered. Please log in." }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    await users.insertOne({
      name: parsed.data.name,
      contactNo: parsed.data.contactNo,
      email,
      passwordHash,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return NextResponse.json({ message: "Registration successful. Please log in." }, { status: 201 });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return NextResponse.json({ message: "This email is already registered. Please log in." }, { status: 409 });
    }
    console.error("Registration error:", error);
    return NextResponse.json({ message: "Registration failed. Please try again." }, { status: 500 });
  }
}
