import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getAuthUserFromRequest } from "@/lib/auth";
import { reportSchema } from "@/lib/validators";
import type { KeywordDoc, ProjectDoc, ReportDoc } from "@/lib/collections";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const authUser = getAuthUserFromRequest(request);
  if (!authUser) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  try {
    const parsed = reportSchema.safeParse(await request.json());
    if (!parsed.success || !ObjectId.isValid(parsed.data.projectId)) {
      return NextResponse.json({ error: "Invalid report details." }, { status: 400 });
    }
    const db = await getDb();
    const projectId = new ObjectId(parsed.data.projectId);
    const project = await db.collection<ProjectDoc>("projects").findOne({ _id: projectId, ownerId: authUser.userId });
    if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    const keywords = await db.collection<KeywordDoc>("keywords")
      .find({ projectId }).sort({ score: -1 }).limit(10).toArray();
    const total = await db.collection<KeywordDoc>("keywords").countDocuments({ projectId });
    const now = new Date();
    const report: ReportDoc = {
      ownerId: authUser.userId,
      projectId,
      projectName: project.name,
      title: parsed.data.title || `${project.name} — Keyword Analysis`,
      keywordCount: total,
      topKeywords: keywords.map(item => ({
        keyword: item.keyword, volume: item.volume, kd: item.kd, cpc: item.cpc, score: item.score,
      })),
      createdAt: now,
      updatedAt: now,
    };
    const result = await db.collection<ReportDoc>("reports").insertOne(report);
    return NextResponse.json({ id: result.insertedId.toHexString(), message: "Report saved." }, { status: 201 });
  } catch (error) {
    console.error("Report creation error:", error);
    return NextResponse.json({ error: "Could not save report." }, { status: 500 });
  }
}
