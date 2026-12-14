import { sendToBackground, type GenerateReply } from "./messaging";
import type { GenerateRequest, GenerateResponse } from "../types";

export interface GenerateOutcome {
  response?: GenerateResponse;
  error?: string;
  code?: string;
}

export async function generateAlternatives(req: GenerateRequest): Promise<GenerateOutcome> {
  const res = await sendToBackground<GenerateReply>({
    type: "ai:generate",
    requestId: crypto.randomUUID(),
    payload: req,
  });
  if (!res.ok) {
    return { error: res.error, code: res.code };
  }
  return { response: res.data.response };
}

export function variantsForMode(mode: GenerateRequest["mode"], custom: string[]): string[] {
  if (mode === "custom") return custom.length ? custom : ["professional", "friendly", "concise"];
  return mode === "rewrite"
    ? ["professional", "friendly", "concise"]
    : MODE_VARIANTS_ORDER[mode];
}

const MODE_VARIANTS_ORDER: Record<string, string[]> = {
  improve: ["grammar", "clarity", "structure"],
  creative: ["bold", "persuasive", "storytelling"],
  reply: ["accept", "decline", "clarify"],
  tone: ["confident", "polite", "diplomatic"],
};
