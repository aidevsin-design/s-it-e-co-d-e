import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { FONT_ROLE_VARS, MIX_FONT_ID, SITE_FONTS, findFont } from "@/lib/fonts";

const root = process.cwd();
const fontsCss = fs.readFileSync(path.join(root, "app/fonts.css"), "utf8");
const typographyCss = fs.readFileSync(path.join(root, "app/typography.css"), "utf8");

const REGISTERED_FAMILIES = [
  "IRAN",
  "IRAN FaNum",
  "IRAN Kharazmi",
  "IRAN Marker",
  "IRAN Rounded",
  "IRANSans",
  "Parastoo",
  "Samim",
  "Samim FD",
  "Shabnam",
  "Shabnam FD",
  "Tanha",
  "Vazir",
  "Vazir FD",
  "Vazirmatn",
  "Yekan",
];

describe("site fonts", () => {
  it("registers every family from public/fonts in app/fonts.css", () => {
    for (const family of REGISTERED_FAMILIES) {
      expect(fontsCss).toContain(`font-family: "${family}";`);
    }
  });

  it("points every @font-face URL to a real file under public/", () => {
    const urls = [...fontsCss.matchAll(/url\("([^"]+)"\)/g)].map((m) => decodeURI(m[1]));
    expect(urls.length).toBeGreaterThanOrEqual(REGISTERED_FAMILIES.length);
    for (const url of urls) {
      expect(url.startsWith("/fonts/")).toBe(true);
      const file = path.join(root, "public", url.replace(/^\//, ""));
      expect(fs.existsSync(file), `${url} should exist`).toBe(true);
    }
  });

  it("offers every public family in the font switcher catalog", () => {
    const families = SITE_FONTS.map((font) => font.family).join(" ");
    for (const family of REGISTERED_FAMILIES) {
      expect(families, `${family} should be selectable`).toContain(`"${family}"`);
    }
    const ids = SITE_FONTS.map((font) => font.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain(MIX_FONT_ID);
  });

  it("defines a CSS role variable for each family and one fallback selection", () => {
    for (const varName of FONT_ROLE_VARS) {
      expect(typographyCss).toContain(`${varName}:`);
    }
    expect(findFont("missing-font").id).toBe(MIX_FONT_ID);
  });
});
