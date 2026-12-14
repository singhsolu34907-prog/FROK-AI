export type GenerationMode = "rewrite" | "improve" | "creative" | "reply" | "tone" | "custom";

export interface GenerateRequest {
  text: string;
  mode: GenerationMode;
  variants: string[];
  language?: string;
  custom_instruction?: string | null;
}

export interface GenerateResult {
  variant: string;
  text: string;
  error?: string;
}

export interface GenerateResponse {
  request_id: string;
  results: GenerateResult[];
  provider?: string;
  fellBack?: boolean;
  usage?: { prompt_tokens: number; completion_tokens: number };
}

export interface VariantMeta {
  id: string;
  label: string;
  description: string;
}

export const MODE_VARIANTS: Record<Exclude<GenerationMode, "custom">, VariantMeta[]> = {
  rewrite: [
    { id: "professional", label: "Professional", description: "Clear, polished, business-friendly." },
    { id: "friendly", label: "Friendly", description: "Warm, natural, conversational." },
    { id: "concise", label: "Concise", description: "Short, direct, meaningful." },
  ],
  improve: [
    { id: "grammar", label: "Grammar", description: "Fix spelling, grammar and punctuation." },
    { id: "clarity", label: "Clarity", description: "Simpler words, tighter sentences." },
    { id: "structure", label: "Structure", description: "Better flow and organization." },
  ],
  creative: [
    { id: "bold", label: "Bold", description: "Confident, memorable phrasing." },
    { id: "persuasive", label: "Persuasive", description: "Built to convince and convert." },
    { id: "storytelling", label: "Storytelling", description: "Narrative, vivid, human." },
  ],
  reply: [
    { id: "accept", label: "Accept", description: "A warm yes." },
    { id: "decline", label: "Decline", description: "A polite no." },
    { id: "clarify", label: "Clarify", description: "Ask for more detail." },
  ],
  tone: [
    { id: "confident", label: "Confident", description: "Direct and assured." },
    { id: "polite", label: "Polite", description: "Courteous and gracious." },
    { id: "diplomatic", label: "Diplomatic", description: "Tactful in sensitive moments." },
  ],
};

export const MODE_LABELS: Record<GenerationMode, string> = {
  rewrite: "Rewrite",
  improve: "Improve",
  creative: "Creative",
  reply: "Reply",
  tone: "Tone",
  custom: "Custom",
};

export type Theme = "dark" | "light" | "system";

export interface Settings {
  defaultMode: GenerationMode;
  language: string;
  theme: Theme;
  autoLive: boolean;
  exclusions: string[];
}

export const DEFAULT_SETTINGS: Settings = {
  defaultMode: "rewrite",
  language: "auto",
  theme: "dark",
  autoLive: false,
  exclusions: [],
};

export const SETTINGS_KEY = "forkai_settings";
export const AUTH_KEY = "forkai_auth";
export const USAGE_KEY = "forkai_usage";
