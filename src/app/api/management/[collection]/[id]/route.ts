import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { getAuthUserFromRequest, AUTH_COOKIE_NAME } from "@/lib/auth";
import { keywordSchema, profileSchema, projectSchema } from "@/lib/validators";
import { calculateScore } from "@/lib/ahrefs";
import type { KeywordDoc, ProjectDoc, ReportDoc, UserDoc } from "@/lib/collections";

export const runtime = "nodejs";
type Context = { params: Promise<{ collection: string; id: string }> };
type AllowedCollection = "users" | "projects" | "keywords" | "reports";
const allowed = new Set<AllowedCollection>(["users", "projects", "keywords", "reports"]);

export async function PATCH(request: NextRequest, { params }: Context) {
  const authUser = getAuthUserFromRequest(request);
  if (!authUser || !ObjectId.isValid(authUser.userId)) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  const { collection, id } = await params;
  if (!allowed.has(collection as AllowedCollection)) return NextResponse.json({ error: "Unknown table." }, { status: 404 });

  try {
    const body: unknown = await request.json();
    const db = await getDb();

    if (collection === "users") {
      if (id !== "me") return NextResponse.json({ error: "You can only update your own profile." }, { status: 403 });
      const parsed = profileSchema.safeParse(body);
      if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid profile." }, { status: 400 });
      await db.collection<UserDoc>("users").updateOne(
        { _id: new ObjectId(authUser.userId) },
        { $set: { ...parsed.data, updatedAt: new Date() } }
      );
      return NextResponse.json({ message: "User profile updated." });
    }

    if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid record ID." }, { status: 400 });
    const recordId = new ObjectId(id);

    if (collection === "projects") {
      const parsed = projectSchema.safeParse(body);
      if (!parsed.success) return NextResponse.json({ error: "Enter a valid project name and category." }, { status: 400 });
      const result = await db.collection<ProjectDoc>("projects").updateOne(
        { _id: recordId, ownerId: authUser.userId },
        { $set: { ...parsed.data, updatedAt: new Date() } }
      );
      if (!result.matchedCount) return NextResponse.json({ error: "Project not found." }, { status: 404 });
      return NextResponse.json({ message: "Project updated." });
    }

    if (collection === "keywords") {
      const parsed = keywordSchema.safeParse(body);
      if (!parsed.success) return NextResponse.json({ error: "Enter valid keyword metrics." }, { status: 400 });
      const keyword = await db.collection<KeywordDoc>("keywords").findOne({ _id: recordId });
      if (!keyword) return NextResponse.json({ error: "Keyword not found." }, { status: 404 });
      const ownsProject = await db.collection<ProjectDoc>("projects").findOne({ _id: keyword.projectId, ownerId: authUser.userId });
      if (!ownsProject) return NextResponse.json({ error: "Keyword not found." }, { status: 404 });
      await db.collection<KeywordDoc>("keywords").updateOne(
        { _id: recordId, projectId: keyword.projectId },
        { $set: { ...parsed.data, keyword: parsed.data.keyword.toLowerCase(), score: calculateScore(parsed.data), updatedAt: new Date() } }
      );
      return NextResponse.json({ message: "Keyword updated." });
    }

    const title = typeof body === "object" && body !== null && "title" in body ? String(body.title).trim() : "";
    if (title.length < 2 || title.length > 120) return NextResponse.json({ error: "Report title must be 2–120 characters." }, { status: 400 });
    const result = await db.collection<ReportDoc>("reports").updateOne(
      { _id: recordId, ownerId: authUser.userId },
      { $set: { title, updatedAt: new Date() } }
    );
    if (!result.matchedCount) return NextResponse.json({ error: "Report not found." }, { status: 404 });
    return NextResponse.json({ message: "Report updated." });
  } catch (error) {
    console.error("Record update error:", error);
    return NextResponse.json({ error: "Could not update record." }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: Context) {
  const authUser = getAuthUserFromRequest(request);
  if (!authUser || !ObjectId.isValid(authUser.userId)) return NextResponse.json({ error: "Please log in." }, { status: 401 });
  const { collection, id } = await params;
  if (!allowed.has(collection as AllowedCollection)) return NextResponse.json({ error: "Unknown table." }, { status: 404 });

  try {
    const db = await getDb();

    if (collection === "users") {
      if (id !== "me") return NextResponse.json({ error: "You can only delete your own account." }, { status: 403 });
      const projects = await db.collection<ProjectDoc>("projects").find({ ownerId: authUser.userId }).toArray();
      const projectIds = projects.map(project => project._id).filter((value): value is ObjectId => Boolean(value));
      if (projectIds.length) {
        await db.collection<KeywordDoc>("keywords").deleteMany({ projectId: { $in: projectIds } });
      }
      await Promise.all([
        db.collection<ProjectDoc>("projects").deleteMany({ ownerId: authUser.userId }),
        db.collection<ReportDoc>("reports").deleteMany({ ownerId: authUser.userId }),
        db.collection<UserDoc>("users").deleteOne({ _id: new ObjectId(authUser.userId) }),
      ]);
      const response = NextResponse.json({ message: "Account and your project data were deleted." });
      response.cookies.set(AUTH_COOKIE_NAME, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
      return response;
    }

    if (!ObjectId.isValid(id)) return NextResponse.json({ error: "Invalid record ID." }, { status: 400 });
    const recordId = new ObjectId(id);

    if (collection === "projects") {
      const project = await db.collection<ProjectDoc>("projects").findOne({ _id: recordId, ownerId: authUser.userId });
      if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
      await Promise.all([
        db.collection<KeywordDoc>("keywords").deleteMany({ projectId: recordId }),
        db.collection<ReportDoc>("reports").deleteMany({ projectId: recordId, ownerId: authUser.userId }),
        db.collection<ProjectDoc>("projects").deleteOne({ _id: recordId, ownerId: authUser.userId }),
      ]);
      return NextResponse.json({ message: "Project and its keyword/report records deleted." });
    }

    if (collection === "keywords") {
      const keyword = await db.collection<KeywordDoc>("keywords").findOne({ _id: recordId });
      if (!keyword) return NextResponse.json({ error: "Keyword not found." }, { status: 404 });
      const ownsProject = await db.collection<ProjectDoc>("projects").findOne({ _id: keyword.projectId, ownerId: authUser.userId });
      if (!ownsProject) return NextResponse.json({ error: "Keyword not found." }, { status: 404 });
      await db.collection<KeywordDoc>("keywords").deleteOne({ _id: recordId, projectId: keyword.projectId });
      return NextResponse.json({ message: "Keyword deleted." });
    }

    const result = await db.collection<ReportDoc>("reports").deleteOne({ _id: recordId, ownerId: authUser.userId });
    if (!result.deletedCount) return NextResponse.json({ error: "Report not found." }, { status: 404 });
    return NextResponse.json({ message: "Report deleted." });
  } catch (error) {
    console.error("Record delete error:", error);
    return NextResponse.json({ error: "Could not delete record." }, { status: 500 });
  }
}
