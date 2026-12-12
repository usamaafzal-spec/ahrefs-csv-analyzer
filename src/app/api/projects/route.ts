import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { projectSchema } from "@/lib/validators";
import type { ProjectDoc } from "@/lib/collections";
import { apiError } from "@/lib/responses";

export const runtime = "nodejs";

// DEMO ONLY: endpoints are public. Add authentication before production.
export async function GET() {
  try {
    const db = await getDb();
    const projects = await db.collection<ProjectDoc>("projects")
      .find({}, { projection: { name: 1, nicheType: 1, createdAt: 1 } })
      .sort({ createdAt: -1 }).limit(20).toArray();
    return NextResponse.json({ projects: projects.map(p => ({
      id: p._id?.toHexString(), name: p.name, nicheType: p.nicheType, createdAt: p.createdAt
    })) });
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try {
    const json: unknown = await request.json();
    const parsed = projectSchema.safeParse(json);
    if (!parsed.success) return NextResponse.json({ error: "Invalid project name / niche type." }, { status: 400 });
    const db = await getDb();
    const result = await db.collection<ProjectDoc>("projects").insertOne({
      ...parsed.data, createdAt: new Date()
    });
    return NextResponse.json({ id: result.insertedId.toHexString() }, { status: 201 });
  } catch (error) { return apiError(error); }
}
