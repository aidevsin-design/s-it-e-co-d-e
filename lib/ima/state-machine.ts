// lib/ima/state-machine.ts
import type { PipelineState, Stage, StageResult } from "./types";
import { STAGE_ORDER as ORDER } from "./types";

export function createPipeline(context: PipelineState["context"]): PipelineState {
  return { current: ORDER[0], history: [], context };
}

export function advance(state: PipelineState, result: StageResult): PipelineState {
  if (!result.passed) {
    return state; // blocked: do not advance
  }
  const idx = ORDER.indexOf(state.current);
  const next = idx + 1 < ORDER.length ? ORDER[idx + 1] : state.current;
  return { current: next, history: [...state.history, result], context: state.context };
}

export function isComplete(state: PipelineState): boolean {
  return state.current === "finalize" && state.history.some((h) => h.stage === "finalize" && h.passed);
}

export function gate(stage: Stage, predicate: () => boolean, notes: string): StageResult {
  return { stage, passed: predicate(), notes };
}
