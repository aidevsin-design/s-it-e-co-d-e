import { describe, expect, it } from "vitest";
import {
  PROMPT_SUGGESTIONS,
  TOOL_CATEGORIES,
  TOOL_TEMPLATES,
  TOOLS,
  countToolsByCategory,
  filterTools,
  normalizeToolsQuery,
} from "@/lib/tools/catalog";

describe("tools catalog honesty and integrity", () => {
  it("keeps category ids unique and includes the 'all' bucket", () => {
    const ids = TOOL_CATEGORIES.map((category) => category.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids[0]).toBe("all");
    expect(TOOL_CATEGORIES.map((category) => category.label)).toEqual([
      "همه ابزارها",
      "دستیار هوشمند",
      "تصویر و طراحی",
      "متن و محتوا",
      "سایت و سئو",
    ]);
  });

  it("only lets ready tools carry an internal href and keeps preview tools honest", () => {
    const ids = new Set<string>();
    for (const tool of TOOLS) {
      expect(ids.has(tool.id)).toBe(false);
      ids.add(tool.id);
      expect(tool.title.length).toBeGreaterThan(0);
      expect(tool.description.length).toBeGreaterThan(0);
      expect(TOOL_CATEGORIES.some((category) => category.id === tool.category)).toBe(true);

      if (tool.status === "ready") {
        expect(tool.href).toMatch(/^\/(?!\/)/);
      } else {
        expect(tool.href).toBeUndefined();
      }
    }
  });

  it("features the three image preview tools with honest soon status", () => {
    const featured = TOOLS.filter((tool) => tool.featured);
    expect(featured.map((tool) => tool.id)).toEqual([
      "image-gen",
      "image-upscale",
      "image-remove-bg",
    ]);
    expect(featured.every((tool) => tool.status === "soon")).toBe(true);
    expect(featured.every((tool) => tool.category === "image")).toBe(true);
    expect(featured.find((tool) => tool.id === "image-gen")?.modelLabel).toBe("نوبانانا خودکار");
  });

  it("counts tools per category consistently", () => {
    const counts = countToolsByCategory(TOOLS);
    expect(counts.all).toBe(TOOLS.length);
    const sum = counts.ai + counts.image + counts.text + counts.site;
    expect(sum).toBe(counts.all);
    for (const category of ["ai", "image", "text", "site"] as const) {
      expect(counts[category]).toBe(TOOLS.filter((tool) => tool.category === category).length);
    }
  });

  it("keeps template and prompt previews unique and non-empty", () => {
    const templateIds = TOOL_TEMPLATES.map((template) => template.id);
    expect(new Set(templateIds).size).toBe(templateIds.length);
    expect(TOOL_TEMPLATES.length).toBeGreaterThanOrEqual(4);
    for (const template of TOOL_TEMPLATES) {
      expect(template.title.length).toBeGreaterThan(0);
      expect(template.description.length).toBeGreaterThan(0);
      expect(template.prompt.length).toBeGreaterThan(0);
      expect(template.tag.length).toBeGreaterThan(0);
    }

    expect(new Set(PROMPT_SUGGESTIONS).size).toBe(PROMPT_SUGGESTIONS.length);
    expect(PROMPT_SUGGESTIONS.length).toBeGreaterThanOrEqual(4);
    expect(PROMPT_SUGGESTIONS.every((prompt) => prompt.trim().length > 0)).toBe(true);
  });
});

describe("tools filtering", () => {
  it("normalizes Persian/Arabic characters, ZWNJ and whitespace", () => {
    expect(normalizeToolsQuery("  توليد   تصوير  ")).toBe("تولید تصویر");
    expect(normalizeToolsQuery("به‌زودی")).toBe("به زودی");
    expect(normalizeToolsQuery("كُدرا")).toBe("کُدرا");
    expect(normalizeToolsQuery("   ")).toBe("");
  });

  it("returns every tool for empty filters", () => {
    expect(filterTools(TOOLS)).toHaveLength(TOOLS.length);
    expect(filterTools(TOOLS, { category: "all", query: "   " })).toHaveLength(TOOLS.length);
  });

  it("filters by category and combines with search", () => {
    const image = filterTools(TOOLS, { category: "image" });
    expect(image.length).toBeGreaterThan(0);
    expect(image.every((tool) => tool.category === "image")).toBe(true);

    const readyText = filterTools(TOOLS, { category: "text", query: "گفتار" });
    expect(readyText.map((tool) => tool.id)).toEqual(["tts"]);

    const noMatch = filterTools(TOOLS, { category: "image", query: "سئو" });
    expect(noMatch).toEqual([]);
  });

  it("matches title, description, model label and status labels", () => {
    expect(filterTools(TOOLS, { query: "نوبانانا" }).map((tool) => tool.id)).toEqual(["image-gen"]);
    expect(filterTools(TOOLS, { query: "پس زمینه" }).map((tool) => tool.id)).toEqual([
      "image-remove-bg",
    ]);
    expect(filterTools(TOOLS, { query: "آماده" }).every((tool) => tool.status === "ready")).toBe(
      true,
    );
    expect(filterTools(TOOLS, { query: "به زودی" }).every((tool) => tool.status === "soon")).toBe(
      true,
    );
  });

  it("does not mutate the catalog when filtering", () => {
    const snapshot = TOOLS.map((tool) => ({ ...tool }));
    expect(filterTools(TOOLS, { category: "site", query: "سئو" }).map((tool) => tool.id)).toEqual([
      "seo",
    ]);
    expect(TOOLS.map((tool) => ({ ...tool }))).toEqual(snapshot);
  });
});
