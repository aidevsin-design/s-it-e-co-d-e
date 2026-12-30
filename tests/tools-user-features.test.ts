import { describe, expect, it } from "vitest";
import {
  countUserFeaturesBySource,
  type UserFeature,
  USER_FEATURES,
} from "@/lib/tools/user-features";

describe("user-submitted features", () => {
  it("loads all pasted features with ids, titles, descriptions and sources", () => {
    expect(USER_FEATURES.length).toBeGreaterThan(0);

    for (const feature of USER_FEATURES) {
      expect(typeof feature.id).toBe("string");
      expect(feature.id.length).toBeGreaterThan(0);
      expect(typeof feature.title).toBe("string");
      expect(feature.title.length).toBeGreaterThan(0);
      expect(typeof feature.description).toBe("string");
      expect(feature.description.length).toBeGreaterThan(0);
      expect(["claude-code", "auth0"]).toContain(feature.source);
    }
  });

  it("has no duplicate ids", () => {
    const ids = USER_FEATURES.map((feature) => feature.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("splits features into claude-code and auth0 sources", () => {
    const claudeCode = USER_FEATURES.filter((f) => f.source === "claude-code");
    const auth0 = USER_FEATURES.filter((f) => f.source === "auth0");
    expect(claudeCode.length).toBeGreaterThan(0);
    expect(auth0.length).toBeGreaterThan(0);
    expect(claudeCode.length + auth0.length).toBe(USER_FEATURES.length);
  });

  it("counts features by source", () => {
    const counts = countUserFeaturesBySource();
    expect(counts["claude-code"] + counts.auth0).toBe(USER_FEATURES.length);
    expect(counts["claude-code"]).toBe(
      USER_FEATURES.filter((f) => f.source === "claude-code").length,
    );
    expect(counts.auth0).toBe(USER_FEATURES.filter((f) => f.source === "auth0").length);
  });

  it("honors a custom features list", () => {
    const sample: ReadonlyArray<UserFeature> = [
      { id: "uf-sample", title: "نमونه", description: "توضیح نمونه", source: "auth0" },
    ];
    expect(countUserFeaturesBySource(sample).auth0).toBe(1);
    expect(countUserFeaturesBySource(sample)["claude-code"]).toBe(0);
  });
});
