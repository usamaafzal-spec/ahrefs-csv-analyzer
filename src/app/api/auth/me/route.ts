import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/mongodb";
import { getAuthUserFromRequest } from "@/lib/auth";
import type { UserDoc } from "@/lib/collections";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const authUser = getAuthUserFromRequest(request);
  if (!authUser || !ObjectId.isValid(authUser.userId)) {
    return NextResponse.json({ message: "Please log in." }, { status: 401 });
  }
  try {
    const db = await getDb();
    const user = await db.collection<UserDoc>("users").findOne(
      { _id: new ObjectId(authUser.userId) },
      { projection: { passwordHash: 0, password: 0 } }
    );
    if (!user) return NextResponse.json({ message: "Account not found." }, { status: 404 });
    return NextResponse.json({ user: { id: user._id!.toString(), name: user.name, contactNo: user.contactNo, email: user.email } });
  } catch (error) {
    console.error("Profile lookup error:", error);
    return NextResponse.json({ message: "Could not load account." }, { status: 500 });
  }
}
