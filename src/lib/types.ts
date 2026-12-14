export type NicheType = "SaaS" | "APK" | "Content Website";

export interface KeywordInput {
  keyword: string;
  volume: number | null;
  kd: number | null;
  cpc: number | null;
}

export interface KeywordRecord extends KeywordInput {
  id: string;
  score: number;
}

export interface AnalysisResult {
  projectId: string;
  total: number;
  topKeywords: KeywordRecord[];
}
