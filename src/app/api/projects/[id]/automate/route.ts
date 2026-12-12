import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import type { KeywordDoc, ProjectDoc } from "@/lib/collections";
import { apiError } from "@/lib/responses";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid project ID" }, { status: 400 });
  const url = process.env.N8N_WEBHOOK_URL;
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!url || !secret) return NextResponse.json({ error: "Configure N8N_WEBHOOK_URL and N8N_WEBHOOK_SECRET" }, { status: 503 });
  // Avoid accidentally sending analysis data to arbitrary/unsecured destinations.
  if (!url.startsWith("https://") && !url.startsWith("http://localhost:")) {
    return NextResponse.json({ error: "n8n webhook must use HTTPS" }, { status: 500 });
  }
  try {
    const db = await getDb();
    const projectId = new ObjectId(id);
    const project = await db.collection<ProjectDoc>("projects").findOne({ _id: projectId });
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    const top = await db.collection<KeywordDoc>("keywords")
      .find({ projectId }).sort({ score: -1 }).limit(10).toArray();
    if (!top.length) return NextResponse.json({ error: "Upload keywords first" }, { status: 400 });
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-ahrefs-secret": secret },
      body: JSON.stringify({ projectId: id, projectName: project.name,
        nicheType: project.nicheType, topKeywords: top.map(k => ({
          keyword: k.keyword, volume: k.volume, kd: k.kd, cpc: k.cpc, score: k.score
        })) }),
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) return NextResponse.json({ error: `n8n webhook error: ${response.status}` }, { status: 502 });
    return NextResponse.json({ ok: true, message: "Sent top 10 keywords to n8n" });
  } catch (error) { return apiError(error); }
}
