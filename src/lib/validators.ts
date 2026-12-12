import { z } from "zod";

export const projectSchema = z.object({
  name: z.string().trim().min(2).max(100),
  nicheType: z.enum(["SaaS", "APK", "Content Website"]),
});

export const keywordSchema = z.object({
  keyword: z.string().trim().min(2).max(250),
  volume: z.number().nonnegative().max(1_000_000_000).nullable(),
  kd: z.number().min(0).max(100).nullable(),
  cpc: z.number().nonnegative().max(1_000_000).nullable(),
});

export const batchSchema = z.object({
  rows: z.array(keywordSchema).min(1).max(150),
});
