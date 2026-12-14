import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getAuthUserFromRequest } from "@/lib/auth";
import { projectSchema } from "@/lib/validators";
import type { ProjectDoc } from "@/lib/collections";
import { apiError } from "@/lib/responses";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const authUser = getAuthUserFromRequest(request);
  if (!authUser) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  try {
    const db = await getDb();
    const projects = await db.collection<ProjectDoc>("projects")
      .find({ ownerId: authUser.userId }, { projection: { name: 1, nicheType: 1, createdAt: 1 } })
      .sort({ createdAt: -1 }).limit(20).toArray();
    return NextResponse.json({ projects: projects.map(p => ({
      id: p._id?.toHexString(), name: p.name, nicheType: p.nicheType, createdAt: p.createdAt
    })) });
  } catch (error) { return apiError(error); }
}

export async function POST(request: NextRequest) {
  const authUser = getAuthUserFromRequest(request);
  if (!authUser) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  try {
    const json: unknown = await request.json();
    const parsed = projectSchema.safeParse(json);
    if (!parsed.success) return NextResponse.json({ error: "Invalid project name / niche type." }, { status: 400 });
    const db = await getDb();
    const result = await db.collection<ProjectDoc>("projects").insertOne({
      ...parsed.data,
      ownerId: authUser.userId,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    return NextResponse.json({ id: result.insertedId.toHexString() }, { status: 201 });
  } catch (error) { return apiError(error); }
}
