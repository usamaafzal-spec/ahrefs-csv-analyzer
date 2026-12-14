import type { ObjectId } from "mongodb";
import type { KeywordInput, NicheType } from "./types";

export interface UserDoc {
  _id?: ObjectId;
  name: string;
  contactNo: string;
  email: string;
  passwordHash?: string;
  password?: string; // legacy field name from the earlier starter login module
  createdAt: Date;
  updatedAt?: Date;
}

export interface ProjectDoc {
  _id?: ObjectId;
  ownerId: string;
  name: string;
  nicheType: NicheType;
  createdAt: Date;
  updatedAt?: Date;
}

export interface KeywordDoc extends KeywordInput {
  _id?: ObjectId;
  projectId: ObjectId;
  score: number;
  updatedAt: Date;
}

export interface ReportDoc {
  _id?: ObjectId;
  ownerId: string;
  projectId: ObjectId;
  projectName: string;
  title: string;
  keywordCount: number;
  topKeywords: Array<{
    keyword: string;
    volume: number | null;
    kd: number | null;
    cpc: number | null;
    score: number;
  }>;
  createdAt: Date;
  updatedAt: Date;
}
