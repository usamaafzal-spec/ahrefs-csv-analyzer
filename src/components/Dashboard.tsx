"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import { parseAhrefsRow } from "@/lib/ahrefs";
import type { AnalysisResult, KeywordInput, NicheType } from "@/lib/types";

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const MAX_ROWS = 5000;
const BATCH_SIZE = 150;

async function readJson(response: Response): Promise<Record<string, unknown>> {
  const body: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = body && typeof body === "object" && "error" in body ? String(body.error) : `HTTP ${response.status}`;
    throw new Error(message);
  }
  return body as Record<string, unknown>;
}

export default function Dashboard() {
  const router = useRouter();
  const [projectName, setProjectName] = useState("My first Ahrefs research");
  const [nicheType, setNicheType] = useState<NicheType>("SaaS");
  const [rows, setRows] = useState<KeywordInput[]>([]);
  const [status, setStatus] = useState("Step 1: MongoDB connect karein, phir CSV select karein.");
  const [health, setHealth] = useState("Not checked");
  const [busy, setBusy] = useState(false);
  const [projectId, setProjectId] = useState("");
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      localStorage.removeItem("token");
      router.replace("/login");
    }
  }

  async function checkDatabase() {
    try {
      setHealth("Checking...");
      const response = await fetch("/api/health", { cache: "no-store" });
      const data = await readJson(response);
      setHealth(data.ok === true ? "Connected ✅" : "Not connected ❌");
    } catch (error) {
      setHealth("Not connected ❌");
      setStatus(error instanceof Error ? error.message : "Connection failed");
    }
  }

  function onFileSelected(file: File | undefined) {
    setAnalysis(null);
    setProjectId("");
    setRows([]);
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setStatus("File max 8MB rakhein (MVP limit). Large imports later worker/VPS par hongay.");
      return;
    }
    setStatus("Reading CSV inside your browser...");
    Papa.parse<Record<string, unknown>>(file, {
      header: true,
      skipEmptyLines: "greedy",
      worker: true,
      complete: (result) => {
        const valid = result.data.map(parseAhrefsRow).filter((row): row is KeywordInput => row !== null);
        if (!valid.length) {
          setStatus("No valid keywords. CSV must contain a Keyword or Keywords column.");
          return;
        }
        const capped = valid.slice(0, MAX_ROWS);
        setRows(capped);
        setStatus(`CSV ready: ${capped.length} valid rows. ${valid.length > MAX_ROWS ? `Only first ${MAX_ROWS} used. ` : ""}${result.errors.length} parse warnings.`);
      },
      error: (error) => setStatus(`CSV parsing failed: ${error.message}`)
    });
  }

  async function importCsv() {
    if (!rows.length || projectName.trim().length < 2) return;
    setBusy(true);
    setAnalysis(null);
    try {
      let id = projectId;
      if (!id) {
        setStatus("Creating project in MongoDB...");
        const response = await fetch("/api/projects", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ name: projectName.trim(), nicheType })
        });
        const project = await readJson(response);
        id = String(project.id);
        setProjectId(id);
      }
      for (let index = 0; index < rows.length; index += BATCH_SIZE) {
        setStatus(`Saving keywords ${index + 1}–${Math.min(index + BATCH_SIZE, rows.length)} / ${rows.length}...`);
        const response = await fetch(`/api/projects/${id}/keywords`, {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ rows: rows.slice(index, index + BATCH_SIZE) })
        });
        await readJson(response);
      }
      const results = await readJson(await fetch(`/api/projects/${id}/analysis`, { cache: "no-store" }));
      setAnalysis(results as unknown as AnalysisResult);
      try {
        await readJson(await fetch("/api/reports", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ projectId: id }),
        }));
        setStatus(`Success! ${results.total} unique keywords are saved in MongoDB. A report was also saved.`);
      } catch {
        setStatus(`Success! ${results.total} unique keywords are saved in MongoDB. Report could not be saved; you can analyze again after checking the database.`);
      }
    } catch (error) {
      setStatus(`Upload error: ${error instanceof Error ? error.message : String(error)}. Fix it and press Analyze again.`);
    } finally { setBusy(false); }
  }

  async function sendToN8n() {
    if (!projectId) return;
    setBusy(true);
    try {
      const body = await readJson(await fetch(`/api/projects/${projectId}/automate`, { method: "POST" }));
      setStatus(String(body.message));
    } catch (error) {
      setStatus(`n8n: ${error instanceof Error ? error.message : String(error)}`);
    } finally { setBusy(false); }
  }

  return (
    <>
      <nav className="app-nav">
        <span>Ahrefs Analyzer Workspace</span>
        <div className="app-nav-actions">
          <Link href="/dashboard/records">Manage 4 Database Tables</Link>
          <button className="logout-button" onClick={() => void handleLogout()}>Logout</button>
        </div>
      </nav>
      <header className="hero">
        <div className="tag">NEXT.JS + MONGODB + N8N</div>
        <h1>Ahrefs CSV Analyzer</h1>
        <p>Starter project: upload Ahrefs CSV → analyze keywords → save to MongoDB → send top ideas to n8n.</p>
      </header>
      <div className="notice"><strong>Demo note:</strong> scores are illustrative, not profit predictions. Your account is protected by JWT authentication. CSV parsing happens in your browser.</div>
      <div className="grid">
        <section className="panel">
          <h2>1. Database connection</h2>
          <p>First set <code>MONGODB_URI</code> inside <code>.env.local</code>, then check.</p>
          <button onClick={() => void checkDatabase()} disabled={busy}>Test MongoDB</button>
          <span className="pill">{health}</span>
        </section>
        <section className="panel">
          <h2>2. Project details</h2>
          <label>Project name<input value={projectName} maxLength={100} onChange={(e) => setProjectName(e.target.value)} disabled={busy || !!projectId}/></label>
          <label>Business idea category<select value={nicheType} onChange={(e) => setNicheType(e.target.value as NicheType)} disabled={busy || !!projectId}>
            <option>SaaS</option><option>APK</option><option>Content Website</option>
          </select></label>
          <p className="subtle">Category is saved as project metadata. Specialized niche classification is a future module.</p>
        </section>
        <section className="panel wide">
          <h2>3. Upload Ahrefs CSV</h2>
          <p>Supported columns: <code>Keyword</code> (required), <code>Volume</code>, <code>KD</code>, <code>CPC</code>. Alternative headers are also supported.</p>
          <input aria-label="Choose CSV file" type="file" accept=".csv,text/csv" disabled={busy} onChange={(e) => onFileSelected(e.target.files?.[0])}/>
          <div className="actions"><button onClick={() => void importCsv()} disabled={busy || !rows.length || projectName.trim().length < 2}>{busy ? "Working..." : `Analyze ${rows.length || ""} keywords`}</button>
          {analysis && <button className="secondary" disabled={busy} onClick={() => void sendToN8n()}>Send top 10 to n8n</button>}</div>
          <div role="status" className="status">{status}</div>
          {projectId && <p className="subtle">MongoDB project ID: <code>{projectId}</code></p>}
        </section>
      </div>
      {analysis && (
        <section className="panel results">
          <div className="row"><h2>4. Ranked keyword opportunities</h2><strong>{analysis.total} unique keywords</strong></div>
          <p className="subtle">Score = 50% demand + 35% low difficulty + 15% CPC signal. Missing metrics get a neutral value.</p>
          <div className="tablewrap"><table><thead><tr><th>#</th><th>Keyword</th><th>Volume</th><th>KD</th><th>CPC</th><th>Score /100</th></tr></thead>
          <tbody>{analysis.topKeywords.map((row, index) => <tr key={row.id}><td>{index + 1}</td><td>{row.keyword}</td><td>{row.volume ?? "?"}</td><td>{row.kd ?? "?"}</td><td>{row.cpc === null ? "?" : `$${row.cpc}`}</td><td><strong>{row.score}</strong></td></tr>)}</tbody></table></div>
        </section>
      )}
      <footer>Beginner starter • No real-time Ahrefs API • No AI API calls yet</footer>
    </>
  );
}
