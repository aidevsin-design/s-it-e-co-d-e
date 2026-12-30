// lib/ima/context-compiler.ts
import type { CommandSource, CompiledContext, Memory } from "./types";

export function selectMemory(memories: Memory[], request: string): Memory[] {
  const lower = request.toLowerCase();
  return memories.filter((m) => {
    if (m.status === "temporary" && m.expires_at && new Date(m.expires_at) < new Date()) {
      return false;
    }
    return m.content.toLowerCase().split(/\s+/).some((w) => w.length > 3 && lower.includes(w));
  });
}

export function compileContext(source: CommandSource): CompiledContext {
  const memory = selectMemory(source.memory, source.userRequest);
  const rendered = [
    "=== POLICY (P) ===",
    source.policy,
    "=== USER REQUEST (U) ===",
    source.userRequest,
    "=== MEMORY (M) ===",
    memory.map((m) => `[${m.status}:${m.confidence}] ${m.content}`).join("\n") || "(none)",
    "=== EVIDENCE (E) ===",
    source.evidence.join("\n") || "(none)",
  ].join("\n");
  return { policy: source.policy, userRequest: source.userRequest, memory, evidence: source.evidence, rendered };
}

export function buildModelInput(ctx: CompiledContext): string {
  return ctx.rendered;
}
