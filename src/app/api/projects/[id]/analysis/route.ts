import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import type { KeywordDoc } from "@/lib/collections";
import { apiError } from "@/lib/responses";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid project ID" }, { status: 400 });
  try {
    const db = await getDb();
    const projectId = new ObjectId(id);
    const projectExists = await db.collection("projects").findOne({ _id: projectId });
    if (!projectExists) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    const collection = db.collection<KeywordDoc>("keywords");
    const [total, top] = await Promise.all([
      collection.countDocuments({ projectId }),
      collection.find({ projectId }).sort({ score: -1, volume: -1 }).limit(50).toArray()
    ]);
    return NextResponse.json({ projectId: id, total, topKeywords: top.map(row => ({
      id: row._id?.toHexString(), keyword: row.keyword,
      volume: row.volume, kd: row.kd, cpc: row.cpc, score: row.score
    })) });
  } catch (error) { return apiError(error); }
}
