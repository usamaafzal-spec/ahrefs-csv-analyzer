"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type UserRow = { id: string; name: string; contactNo: string; email: string; createdAt?: string };
type ProjectRow = { id: string; name: string; nicheType: string; createdAt?: string };
type KeywordRow = { id: string; projectId: string; keyword: string; volume: number | null; kd: number | null; cpc: number | null; score: number };
type ReportRow = { id: string; projectId: string; projectName: string; title: string; keywordCount: number; createdAt?: string };
type RecordsData = { user: UserRow | null; projects: ProjectRow[]; keywords: KeywordRow[]; reports: ReportRow[] };
type TableName = "users" | "projects" | "keywords" | "reports";

async function parseResponse(response: Response): Promise<Record<string, unknown>> {
  const data: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data && typeof data === "object" && "error" in data
      ? String(data.error)
      : data && typeof data === "object" && "message" in data
        ? String(data.message)
        : `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data as Record<string, unknown>;
}

function numberOrNull(value: string): number | null | "invalid" {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : "invalid";
}

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

export default function RecordsManager() {
  const router = useRouter();
  const [data, setData] = useState<RecordsData>({ user: null, projects: [], keywords: [], reports: [] });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("Loading your database records...");

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const response = await parseResponse(await fetch("/api/management", { cache: "no-store" }));
      setData(response as unknown as RecordsData);
      setStatus("Your four database collections are loaded.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not load records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadRecords(); }, [loadRecords]);

  async function saveUpdate(collection: TableName, id: string, body: Record<string, unknown>) {
    setBusy(true);
    try {
      const response = await parseResponse(await fetch(`/api/management/${collection}/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }));
      setStatus(String(response.message || "Record updated."));
      await loadRecords();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  }

  async function updateUser() {
    if (!data.user) return;
    const name = window.prompt("Enter your updated full name:", data.user.name);
    if (name === null) return;
    const contactNo = window.prompt("Enter your updated contact number:", data.user.contactNo);
    if (contactNo === null) return;
    await saveUpdate("users", "me", { name, contactNo });
  }

  async function updateProject(row: ProjectRow) {
    const name = window.prompt("Enter project name:", row.name);
    if (name === null) return;
    const nicheType = window.prompt("Enter category: SaaS, APK, or Content Website", row.nicheType);
    if (nicheType === null) return;
    await saveUpdate("projects", row.id, { name, nicheType });
  }

  async function updateKeyword(row: KeywordRow) {
    const keyword = window.prompt("Keyword:", row.keyword);
    if (keyword === null) return;
    const volumeText = window.prompt("Search volume (leave blank for unknown):", row.volume === null ? "" : String(row.volume));
    if (volumeText === null) return;
    const kdText = window.prompt("Keyword difficulty 0–100 (blank for unknown):", row.kd === null ? "" : String(row.kd));
    if (kdText === null) return;
    const cpcText = window.prompt("CPC (blank for unknown):", row.cpc === null ? "" : String(row.cpc));
    if (cpcText === null) return;
    const volume = numberOrNull(volumeText);
    const kd = numberOrNull(kdText);
    const cpc = numberOrNull(cpcText);
    if (volume === "invalid" || kd === "invalid" || cpc === "invalid") {
      setStatus("Metrics must be valid numbers or left blank.");
      return;
    }
    await saveUpdate("keywords", row.id, { keyword, volume, kd, cpc });
  }

  async function updateReport(row: ReportRow) {
    const title = window.prompt("Enter report title:", row.title);
    if (title === null) return;
    await saveUpdate("reports", row.id, { title });
  }

  async function deleteRecord(collection: TableName, id: string, label: string) {
    const warning = collection === "users"
      ? "Delete your account? This also deletes your projects, keywords, and reports. This cannot be undone."
      : `Delete ${label}? This action cannot be undone.`;
    if (!window.confirm(warning)) return;
    setBusy(true);
    try {
      const response = await parseResponse(await fetch(`/api/management/${collection}/${id}`, { method: "DELETE" }));
      setStatus(String(response.message || "Record deleted."));
      if (collection === "users") {
        localStorage.removeItem("token");
        router.replace("/login");
        return;
      }
      await loadRecords();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Delete failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container records-page">
      <nav className="app-nav">
        <span>Assignment 4 · Database CRUD</span>
        <div className="app-nav-actions"><Link href="/dashboard">Back to Analyzer</Link></div>
      </nav>
      <header className="hero records-hero">
        <div className="tag">MONGODB COLLECTION MANAGEMENT</div>
        <h1>Manage Database Tables</h1>
        <p>Update and delete records from all four project collections. Each account can manage only its own data.</p>
      </header>
      <div className="notice" role="status">{status}</div>
      <div className="records-intro"><strong>Four collections:</strong> Users, Projects, Keywords, and Reports.</div>

      <section className="panel records-section">
        <div className="row"><h2>1. Users</h2><span className="pill">{data.user ? 1 : 0} record</span></div>
        {data.user ? <div className="tablewrap"><table><thead><tr><th>Name</th><th>Contact No</th><th>Email</th><th>Actions</th></tr></thead>
          <tbody><tr><td>{data.user.name}</td><td>{data.user.contactNo}</td><td>{data.user.email}</td><td className="table-actions">
            <button disabled={busy} onClick={() => void updateUser()}>Update</button>
            <button className="danger-button" disabled={busy} onClick={() => void deleteRecord("users", "me", "your account")}>Delete</button>
          </td></tr></tbody></table></div> : <p>No user record found.</p>}
        <p className="subtle">Your password hash is never displayed in this table.</p>
      </section>

      <section className="panel records-section">
        <div className="row"><h2>2. Projects</h2><span className="pill">{data.projects.length} records</span></div>
        <div className="tablewrap"><table><thead><tr><th>Project name</th><th>Category</th><th>Created</th><th>Actions</th></tr></thead><tbody>
          {data.projects.map(row => <tr key={row.id}><td>{row.name}</td><td>{row.nicheType}</td><td>{formatDate(row.createdAt)}</td><td className="table-actions"><button disabled={busy} onClick={() => void updateProject(row)}>Update</button><button className="danger-button" disabled={busy} onClick={() => void deleteRecord("projects", row.id, row.name)}>Delete</button></td></tr>)}
          {!data.projects.length && <tr><td colSpan={4}>No projects yet. Analyze a CSV to create one.</td></tr>}
        </tbody></table></div>
      </section>

      <section className="panel records-section">
        <div className="row"><h2>3. Keywords</h2><span className="pill">{data.keywords.length} records (latest 200)</span></div>
        <div className="tablewrap"><table><thead><tr><th>Keyword</th><th>Volume</th><th>KD</th><th>CPC</th><th>Score</th><th>Actions</th></tr></thead><tbody>
          {data.keywords.map(row => <tr key={row.id}><td>{row.keyword}</td><td>{row.volume ?? "—"}</td><td>{row.kd ?? "—"}</td><td>{row.cpc ?? "—"}</td><td>{row.score}</td><td className="table-actions"><button disabled={busy} onClick={() => void updateKeyword(row)}>Update</button><button className="danger-button" disabled={busy} onClick={() => void deleteRecord("keywords", row.id, row.keyword)}>Delete</button></td></tr>)}
          {!data.keywords.length && <tr><td colSpan={6}>No keywords yet. Upload and analyze a CSV to create them.</td></tr>}
        </tbody></table></div>
      </section>

      <section className="panel records-section">
        <div className="row"><h2>4. Reports</h2><span className="pill">{data.reports.length} records</span></div>
        <div className="tablewrap"><table><thead><tr><th>Report title</th><th>Project</th><th>Keywords</th><th>Created</th><th>Actions</th></tr></thead><tbody>
          {data.reports.map(row => <tr key={row.id}><td>{row.title}</td><td>{row.projectName}</td><td>{row.keywordCount}</td><td>{formatDate(row.createdAt)}</td><td className="table-actions"><button disabled={busy} onClick={() => void updateReport(row)}>Update</button><button className="danger-button" disabled={busy} onClick={() => void deleteRecord("reports", row.id, row.title)}>Delete</button></td></tr>)}
          {!data.reports.length && <tr><td colSpan={5}>No reports yet. A report is generated when you analyze a CSV after logging in.</td></tr>}
        </tbody></table></div>
      </section>
      {loading && <p className="subtle">Refreshing records...</p>}
      <footer>Assignment 4 • Create, read, update, and delete • Protected by JWT authentication</footer>
    </main>
  );
}
