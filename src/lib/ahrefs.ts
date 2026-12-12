import type { KeywordInput } from "./types";

// Different Ahrefs reports use different column titles.
function getValue(row: Record<string, unknown>, aliases: string[]) {
  const entry = Object.entries(row).find(([key]) =>
    aliases.includes(key.toLowerCase().trim().replace(/[\s_-]+/g, " "))
  );
  return entry?.[1];
}

function metric(raw: unknown): number | null {
  if (raw === undefined || raw === null || String(raw).trim() === "") return null;
  const normalized = String(raw).replace(/[$€£,%\s]/g, "");
  const num = Number(normalized);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

export function parseAhrefsRow(row: Record<string, unknown>): KeywordInput | null {
  const keyword = String(getValue(row, ["keyword", "keywords", "search term", "query"]) ?? "").trim();
  if (keyword.length < 2 || keyword.length > 250) return null;
  const volume = metric(getValue(row, ["volume", "search volume", "local volume"]));
  const kd = metric(getValue(row, ["kd", "keyword difficulty"]));
  const cpc = metric(getValue(row, ["cpc", "cost per click"]));
  return { keyword, volume, kd: kd !== null && kd <= 100 ? kd : null, cpc };
}

// An illustrative SEO opportunity score, NOT a profit prediction.
// If metric is unknown, use neutral score of 50 (not zero difficulty).
export function calculateScore(item: KeywordInput): number {
  const volumeScore = item.volume === null ? 50 : Math.min(100, (Math.log10(item.volume + 1) / 5) * 100);
  const difficultyScore = item.kd === null ? 50 : 100 - item.kd;
  const cpcScore = item.cpc === null ? 50 : Math.min(100, (item.cpc / 5) * 100);
  return Math.round(volumeScore * 0.5 + difficultyScore * 0.35 + cpcScore * 0.15);
}
