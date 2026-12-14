import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { calculateScore } from "@/lib/ahrefs";
import { getDb } from "@/lib/mongodb";
import { getAuthUserFromRequest } from "@/lib/auth";
import { batchSchema } from "@/lib/validators";
import { apiError } from "@/lib/responses";
import type { KeywordDoc, ProjectDoc } from "@/lib/collections";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Context) {
  const authUser = getAuthUserFromRequest(request);
  if (!authUser) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid project ID" }, { status: 400 });
  try {
    const parsed = batchSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: "Invalid rows (max 150 per batch)." }, { status: 400 });
    const db = await getDb();
    const projectId = new ObjectId(id);
    const projectExists = await db.collection<ProjectDoc>("projects").findOne({ _id: projectId, ownerId: authUser.userId });
    if (!projectExists) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    const collection = db.collection<KeywordDoc>("keywords");
    await collection.createIndex({ projectId: 1, keyword: 1 }, { unique: true });
    const byKeyword = new Map(parsed.data.rows.map(row => [row.keyword.toLowerCase(), row]));
    const ops = [...byKeyword.values()].map(row => ({
      updateOne: {
        filter: { projectId, keyword: row.keyword.toLowerCase() },
        update: { $set: {
          keyword: row.keyword.toLowerCase(),
          volume: row.volume, kd: row.kd, cpc: row.cpc,
          score: calculateScore(row), updatedAt: new Date()
        }, $setOnInsert: { projectId } },
        upsert: true as const
      }
    }));
    const result = await collection.bulkWrite(ops, { ordered: false });
    return NextResponse.json({ processed: byKeyword.size, added: result.upsertedCount, updated: result.modifiedCount });
  } catch (error) { return apiError(error); }
}
