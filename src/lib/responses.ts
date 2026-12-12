import { NextResponse } from "next/server";

export function apiError(error: unknown) {
  console.error("API error:", error);
  return NextResponse.json({ error: "Server error. Check server logs / MongoDB settings." }, { status: 500 });
}
