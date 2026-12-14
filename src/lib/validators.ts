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

const contactNumberSchema = z.string().trim().min(7).max(25)
  .regex(/^[+\d][\d\s().-]{5,23}$/, "Enter a valid contact number.");

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  contactNo: contactNumberSchema,
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(72),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(72),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  contactNo: contactNumberSchema,
});

export const reportSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().trim().min(2).max(120).optional(),
});
