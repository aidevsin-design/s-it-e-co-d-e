import { describe, it, expect } from "vitest";
import { compileContext, selectMemory } from "../lib/ima/context-compiler";
import { createPipeline, advance, gate, isComplete } from "../lib/ima/state-machine";
import { validateResponse } from "../lib/ima/response-validator";

describe("IMA context compiler", () => {
  it("compiles C = P+U+M+E", () => {
    const ctx = compileContext({
      policy: "be honest",
      userRequest: "translate hello",
      memory: [],
      evidence: ["source1"],
    });
    expect(ctx.rendered).toContain("POLICY");
    expect(ctx.rendered).toContain("translate hello");
    expect(ctx.evidence).toEqual(["source1"]);
  });
  it("selects relevant memory", () => {
    const m = selectMemory(
      [{ memory_id: "1", content: "prefers python", category: "pref", source: "user_explicit", confidence: 1, status: "confirmed", created_at: "", updated_at: "", expires_at: null }],
      "write python code"
    );
    expect(m.length).toBe(1);
  });
});

describe("IMA state machine", () => {
  it("blocks advance on failed gate", () => {
    const ctx = compileContext({ policy: "p", userRequest: "u", memory: [], evidence: [] });
    const p = createPipeline(ctx);
    const r = gate("classify_request", () => false, "fail");
    const next = advance(p, r);
    expect(next.current).toBe("classify_request");
  });
  it("advances on passed gate", () => {
    const ctx = compileContext({ policy: "p", userRequest: "u", memory: [], evidence: [] });
    const p = createPipeline(ctx);
    const r = gate("classify_request", () => true, "ok");
    const next = advance(p, r);
    expect(next.current).toBe("determine_tools");
  });
});

describe("IMA response validator", () => {
  it("flags unbacked claims", () => {
    const v = validateResponse("According to studies, X is true", []);
    expect(v.ok).toBe(false);
    expect(v.issues).toContain("unbacked_claim");
  });
  it("accepts clean answer", () => {
    const v = validateResponse("Hello", []);
    expect(v.ok).toBe(true);
  });
});
