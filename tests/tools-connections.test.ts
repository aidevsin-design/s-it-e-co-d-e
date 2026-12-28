import { describe, expect, it } from "vitest";
import {
  MCP_CATEGORIES,
  MCP_CONNECTORS,
  countMcpByCategory,
  filterMcpConnectors,
  getMcpDirectory,
  getPreviewManagedConnectors,
  mcpCategoryLabel,
} from "@/lib/tools/connections";

const EXPECTED_ENGLISH_NAMES = [
  "ElevenLabs",
  "Miro",
  "Gmail",
  "Google Drive",
  "Google Sheets",
  "Google Calendar",
  "Linear",
  "Notion",
  "Stripe",
  "Sentry",
  "Atlassian",
  "Asana",
  "21st.dev Magic",
  "Agility CMS",
  "Ahrefs",
  "AirOps",
  "Airtable",
  "Airwallex",
  "Alkemi",
  "Alpha Vantage",
  "Apify",
  "APIVerve",
  "Attio",
  "Audiense Insights",
  "Audioscript",
  "Axiom",
  "Base44",
  "Basic Memory",
  "Better Stack",
  "BioRender",
  "Brex",
  "Bright Data",
  "Buildkite",
  "Calendly",
  "Candid",
  "Carbon Voice",
  "CB Insights",
  "Waystation",
  "Webflow",
  "Windsor.ai",
  "Wix",
  "WordPress.com",
  "Yardi Virtuoso",
  "Zapier",
  "Zocks",
  "ZoomInfo",
  "Square",
  "Stytch",
  "Supabase",
  "Supadata",
  "Supermetrics",
  "Synapse",
  "Tako",
  "Tango",
  "Tavily",
  "Telnyx",
  "ThoughtSpot",
  "Ticket Tailor",
  "Todoist",
  "Udemy Business",
  "Vibe Marketing",
  "Vibe Prospecting",
  "Port",
  "PostHog",
  "Postman",
  "Prisma",
  "Pylon",
  "QuantConnect",
  "Quartr",
  "Ramp",
  "Razorpay",
  "Replicate",
  "Resend",
  "RudderStack",
  "S&P Global",
  "Sanity",
  "Scholar Gateway",
  "ScrapeGraphAI",
  "Mercado Pago",
  "Mercury",
  "Metaview",
  "Microsoft 365",
  "Mixpanel",
  "monday.com",
  "Moody's",
  "Morningstar",
  "MotherDuck",
  "MSCI",
  "MT Newswires",
  "Neon",
  "Netlify",
  "New Relic",
  "Octagon",
  "Omi",
  "Hugging Face",
  "Hyper3D Rodin",
  "IFTTT",
  "ImageKit",
  "Indeed",
  "InstantDB",
  "Intercom",
  "Jam",
  "Jotform",
  "Klaviyo",
  "Krisp",
  "Lara",
  "Lilt",
  "Local Falcon",
  "Lorikeet",
  "LSEG",
  "Debugg AI",
  "DevRev",
  "DexPaprika",
  "Dice",
  "Dodo Payments",
  "Edubase",
  "Egnyte",
  "Enterpret Wisdom",
  "Espressif RainMaker",
  "Exa",
  "Fellow",
  "Fever Event Discovery",
  "Figma",
  "Financial Datasets",
  "Firecrawl",
  "Fireflies",
  "Fiscal.ai",
  "Gamma",
  "GitLab",
  "Glif",
  "Google Chat",
  "Google Docs",
  "Google Maps Code Assist",
  "Google Search Console",
  "Google Slides",
  "Cloudflare Observability",
  "Cloudflare Radar",
  "Cloudinary",
  "CoinMarketCap",
  "CoinStats",
  "Common Room",
  "Consensus",
  "Contentful",
  "Context7",
  "Craft",
  "Crossbeam",
  "Daloopa",
  "Dart",
  "DataForSEO",
  "DataHub Cloud",
  "Day AI",
];

describe("connections / MCP library data", () => {
  it("keeps category ids unique with 'all' first and Persian labels", () => {
    const ids = MCP_CATEGORIES.map((category) => category.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(["all", "productivity", "developer", "commerce", "data", "content"]);
    expect(MCP_CATEGORIES[0].label).toBe("همه");
    expect(MCP_CATEGORIES.map((category) => category.label)).toEqual([
      "همه",
      "بهره‌وری و تیم",
      "توسعه و زیرساخت",
      "فروش و پرداخت",
      "داده و تحلیل",
      "محتوا و رسانه",
    ]);
  });

  it("includes all 151 reference connectors exactly once with valid fields", () => {
    expect(MCP_CONNECTORS).toHaveLength(151);
    expect(MCP_CONNECTORS.map((connector) => connector.nameEn)).toEqual(EXPECTED_ENGLISH_NAMES);

    const ids = MCP_CONNECTORS.map((connector) => connector.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const connector of MCP_CONNECTORS) {
      expect(connector.id).toMatch(/^[a-z0-9-]+$/);
      expect(connector.name.trim().length).toBeGreaterThan(0);
      expect(connector.nameEn.trim().length).toBeGreaterThan(0);
      expect(connector.description.trim().length).toBeGreaterThan(0);
      expect(connector.description.trim()).not.toBe("—");
      expect(MCP_CATEGORIES.some((category) => category.id === connector.category)).toBe(true);
      expect(mcpCategoryLabel(connector.category).length).toBeGreaterThan(0);
    }
  });

  it("keeps the three sample-managed cards honest and preview-only", () => {
    const previewManaged = getPreviewManagedConnectors();
    expect(previewManaged.map((connector) => connector.id)).toEqual([
      "elevenlabs",
      "miro",
      "gmail",
    ]);
    for (const connector of MCP_CONNECTORS) {
      expect("connected" in connector).toBe(false);
      expect("installed" in connector).toBe(false);
      expect("accessToken" in connector).toBe(false);
    }
  });

  it("builds a 148-item directory excluding the sample-managed strip", () => {
    const directory = getMcpDirectory();
    expect(directory).toHaveLength(148);
    expect(directory.some((connector) => connector.previewManaged)).toBe(false);
    expect(directory.map((connector) => connector.id)).not.toContain("elevenlabs");
    expect(directory.map((connector) => connector.id)).not.toContain("miro");
    expect(directory.map((connector) => connector.id)).not.toContain("gmail");

    const popular = directory.filter((connector) => connector.popular);
    expect(popular.map((connector) => connector.id)).toEqual([
      "google-drive",
      "google-sheets",
      "google-calendar",
      "linear",
      "notion",
      "stripe",
      "sentry",
      "atlassian",
      "asana",
    ]);
  });

  it("counts directory connectors per category consistently", () => {
    const directory = getMcpDirectory();
    const counts = countMcpByCategory(directory);
    expect(counts).toEqual({
      all: 148,
      productivity: 31,
      developer: 36,
      commerce: 22,
      data: 36,
      content: 23,
    });
    const sum = counts.productivity + counts.developer + counts.commerce + counts.data + counts.content;
    expect(sum).toBe(counts.all);
    for (const category of ["productivity", "developer", "commerce", "data", "content"] as const) {
      expect(counts[category]).toBe(
        directory.filter((connector) => connector.category === category).length,
      );
    }
  });
});

describe("connections / MCP filtering", () => {
  it("returns the full directory for empty filters", () => {
    const directory = getMcpDirectory();
    expect(filterMcpConnectors(directory)).toHaveLength(directory.length);
    expect(filterMcpConnectors(directory, { category: "all", query: "   " })).toHaveLength(
      directory.length,
    );
  });

  it("searches Persian names, English names and descriptions", () => {
    const directory = getMcpDirectory();
    expect(filterMcpConnectors(directory, { query: "نوار" }).map((item) => item.id)).toEqual([
      "stripe",
    ]);
    expect(filterMcpConnectors(directory, { query: "stripe" }).map((item) => item.id)).toEqual([
      "stripe",
    ]);
    expect(filterMcpConnectors(directory, { query: "مفهوم" }).map((item) => item.id)).toEqual([
      "notion",
    ]);
    expect(filterMcpConnectors(directory, { query: "سئو" }).map((item) => item.id)).toEqual([
      "ahrefs",
      "airops",
      "dataforseo",
    ]);
    expect(filterMcpConnectors(directory, { query: "اشتراک‌ها" }).map((item) => item.id)).toEqual([
      "stripe",
      "razorpay",
      "dodo-payments",
    ]);
    const dataLabelMatches = filterMcpConnectors(directory, { query: "داده و تحلیل" });
    expect(dataLabelMatches).toHaveLength(36);
    expect(dataLabelMatches.every((item) => item.category === "data")).toBe(true);
  });

  it("normalizes Persian/Arabic characters and ZWNJ for forgiving search", () => {
    const directory = getMcpDirectory();
    expect(filterMcpConnectors(directory, { query: "پرداخت ها" }).map((item) => item.id)).toEqual([
      "stripe",
      "airwallex",
      "square",
      "ramp",
      "razorpay",
      "mercado-pago",
      "mercury",
      "dodo-payments",
    ]);
    expect(filterMcpConnectors(directory, { query: "به‌زودی" })).toHaveLength(directory.length);
    expect(filterMcpConnectors(directory, { query: "  به زودی  " })).toHaveLength(directory.length);
  });

  it("filters by category and combines with search and category labels", () => {
    const directory = getMcpDirectory();
    const commerceIds = [
      "stripe",
      "airwallex",
      "attio",
      "brex",
      "zoominfo",
      "square",
      "synapse",
      "tango",
      "ticket-tailor",
      "vibe-prospecting",
      "pylon",
      "ramp",
      "razorpay",
      "mercado-pago",
      "mercury",
      "intercom",
      "klaviyo",
      "lorikeet",
      "dodo-payments",
      "fever-event-discovery",
      "common-room",
      "crossbeam",
    ];
    expect(
      filterMcpConnectors(directory, { category: "commerce" }).map((item) => item.id),
    ).toEqual(commerceIds);
    expect(
      filterMcpConnectors(directory, { category: "commerce", query: "جهانی" }).map(
        (item) => item.id,
      ),
    ).toEqual(["airwallex"]);
    expect(
      filterMcpConnectors(directory, { category: "commerce", query: "پرداخت" }).map(
        (item) => item.id,
      ),
    ).toEqual(commerceIds);
    expect(
      filterMcpConnectors(directory, { category: "commerce", query: "سئو" }),
    ).toEqual([]);
    expect(
      filterMcpConnectors(directory, { query: "فروش و پرداخت" }).map((item) => item.id),
    ).toEqual(commerceIds);
  });

  it("keeps the expanded reference batch searchable with honest placeholders", () => {
    const directory = getMcpDirectory();
    expect(filterMcpConnectors(directory, { query: "waystation" }).map((item) => item.id)).toEqual([
      "waystation",
    ]);
    expect(filterMcpConnectors(directory, { query: "gitlab" }).map((item) => item.id)).toEqual([
      "gitlab",
    ]);
    expect(filterMcpConnectors(directory, { query: "مایکروسافت" }).map((item) => item.id)).toEqual([
      "microsoft-365",
    ]);
    expect(filterMcpConnectors(directory, { query: "فایرفلایز" }).map((item) => item.id)).toEqual([
      "fireflies",
    ]);
    expect(filterMcpConnectors(directory, { query: "quantconnect" }).map((item) => item.id)).toEqual([
      "quantconnect",
    ]);

    const placeholder = "توضیحی برای این سرویس در فهرست مرجع ثبت نشده است.";
    const placeholders = MCP_CONNECTORS.filter((connector) => connector.description === placeholder);
    expect(placeholders.map((connector) => connector.id)).toEqual([
      "base44",
      "candid",
      "zocks",
      "zoominfo",
      "synapse",
      "tango",
      "vibe-prospecting",
      "omi",
      "krisp",
      "lseg",
      "consensus",
      "craft",
      "day-ai",
    ]);
    for (const connector of placeholders) {
      expect(connector.nameEn).not.toBe("—");
      expect(connector.name).not.toContain("—");
    }
  });

  it("does not mutate the connector list when filtering", () => {
    const directory = getMcpDirectory();
    const snapshot = directory.map((connector) => ({ ...connector }));
    const result = filterMcpConnectors(directory, { category: "data", query: "تحلیل" });
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((connector) => connector.category === "data")).toBe(true);
    expect(directory.map((connector) => ({ ...connector }))).toEqual(snapshot);
    expect(MCP_CONNECTORS).toHaveLength(151);
  });
});
