import type { ObjectId } from "mongodb";
import type { KeywordInput, NicheType } from "./types";

export interface ProjectDoc {
  _id?: ObjectId;
  name: string;
  nicheType: NicheType;
  createdAt: Date;
}

export interface KeywordDoc extends KeywordInput {
  _id?: ObjectId;
  projectId: ObjectId;
  score: number;
  updatedAt: Date;
}
