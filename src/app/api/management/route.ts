import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getAuthUserFromRequest } from "@/lib/auth";
import type { KeywordDoc, ProjectDoc, ReportDoc, UserDoc } from "@/lib/collections";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const authUser = getAuthUserFromRequest(request);
  if (!authUser || !ObjectId.isValid(authUser.userId)) {
    return NextResponse.json({ error: "Please log in." }, { status: 401 });
  }
  try {
    const db = await getDb();
    const [user, projects, reports] = await Promise.all([
      db.collection<UserDoc>("users").findOne(
        { _id: new ObjectId(authUser.userId) },
        { projection: { passwordHash: 0, password: 0 } }
      ),
      db.collection<ProjectDoc>("projects").find({ ownerId: authUser.userId }).sort({ createdAt: -1 }).toArray(),
      db.collection<ReportDoc>("reports").find({ ownerId: authUser.userId }).sort({ createdAt: -1 }).toArray(),
    ]);

    const projectIds = projects.map(project => project._id).filter((id): id is ObjectId => Boolean(id));
    const keywords = projectIds.length
      ? await db.collection<KeywordDoc>("keywords").find({ projectId: { $in: projectIds } })
          .sort({ score: -1 }).limit(200).toArray()
      : [];

    return NextResponse.json({
      user: user ? {
        id: user._id!.toString(), name: user.name, contactNo: user.contactNo, email: user.email,
        createdAt: user.createdAt,
      } : null,
      projects: projects.map(project => ({
        id: project._id!.toString(), name: project.name, nicheType: project.nicheType, createdAt: project.createdAt,
      })),
      keywords: keywords.map(keyword => ({
        id: keyword._id!.toString(), projectId: keyword.projectId.toString(), keyword: keyword.keyword,
        volume: keyword.volume, kd: keyword.kd, cpc: keyword.cpc, score: keyword.score,
      })),
      reports: reports.map(report => ({
        id: report._id!.toString(), projectId: report.projectId.toString(), projectName: report.projectName,
        title: report.title, keywordCount: report.keywordCount, createdAt: report.createdAt,
      })),
    });
  } catch (error) {
    console.error("Management list error:", error);
    return NextResponse.json({ error: "Could not load records." }, { status: 500 });
  }
}
