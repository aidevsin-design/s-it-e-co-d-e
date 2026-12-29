import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const FAVICON_PATH = path.join(process.cwd(), "app", "favicon.ico");
const REFERENCE_BASE64 =
  "AAABAAEAEBACAAAAAACwAAAAFgAAACgAAAAQAAAAIAAAAAEAAQAAAAAAQAAAAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB//gAA/n8AAPw/AAD8PwAA+Z8AAPmfAAD5nwAA888AAPPPAADzzwAA888AAOfnAADn5wAA5+cAAMPDAAB//gAA";

describe("site favicon", () => {
  it("ships a valid 16x16 favicon.ico at the App Router metadata location", () => {
    const bytes = readFileSync(FAVICON_PATH);
    expect(bytes.length).toBe(198);
    expect(bytes.readUInt16LE(0)).toBe(0); // reserved
    expect(bytes.readUInt16LE(2)).toBe(1); // icon type
    expect(bytes.readUInt16LE(4)).toBe(1); // one image
    expect(bytes[6]).toBe(16); // width
    expect(bytes[7]).toBe(16); // height
    const imageSize = bytes.readUInt32LE(14);
    const imageOffset = bytes.readUInt32LE(18);
    expect(imageOffset).toBe(22);
    expect(imageOffset + imageSize).toBe(bytes.length);
  });

  it("matches the provided base64 favicon payload byte for byte", () => {
    const bytes = readFileSync(FAVICON_PATH);
    const reference = Buffer.from(REFERENCE_BASE64, "base64");
    expect(bytes.equals(reference)).toBe(true);
  });
});
