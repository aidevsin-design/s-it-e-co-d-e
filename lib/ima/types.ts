// lib/ima/types.ts
export type MemoryStatus = "confirmed" | "inferred" | "temporary";
export type MemorySource = "user_explicit" | "system_inferred" | "tool_result";

export interface Memory {
  memory_id: string;
  content: string;
  category: string;
  source: MemorySource;
  confidence: number;
  status: MemoryStatus;
  created_at: string;
  updated_at: string;
  expires_at: string | null;
}

export interface CommandSource {
  policy: string; // P
  userRequest: string; // U
  memory: Memory[]; // M
  evidence: string[]; // E
}

export interface CompiledContext {
  policy: string;
  userRequest: string;
  memory: Memory[];
  evidence: string[];
  rendered: string;
}

export type Stage =
  | "classify_request"
  | "determine_tools"
  | "gather_evidence"
  | "generate_answer"
  | "validate_evidence"
  | "check_alignment"
  | "finalize";

export interface StageResult {
  stage: Stage;
  passed: boolean;
  notes: string;
}

export interface PipelineState {
  current: Stage;
  history: StageResult[];
  context: CompiledContext;
}

export const STAGE_ORDER: Stage[] = [
  "classify_request",
  "determine_tools",
  "gather_evidence",
  "generate_answer",
  "validate_evidence",
  "check_alignment",
  "finalize",
];
