import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { BODY_WIDTH } from "../services/hwpx/builders/xmlPrimitives";
import {
  buildHwpxBuffer,
  buildSection0Xml,
  HWPX_MIMETYPE,
} from "../services/hwpx/hwpxBuilder";
import { createSampleFieldTripPlan } from "../services/samplePlan";

/**
 * Inspects the raw ZIP Local File Header at offset 0 to guarantee
 * `mimetype` is truly the first entry and stored with compression method 0 (STORE).
 */
function inspectFirstZipLocalHeader(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const signature = view.getUint32(0, true); // 0x04034b50 ("PK\x03\x04")
  const compressionMethod = view.getUint16(8, true); // 0 = STORE, 8 = DEFLATE
  const fileNameLength = view.getUint16(26, true);
  const nameBytes = bytes.slice(30, 30 + fileNameLength);
  const fileName = new TextDecoder().decode(nameBytes);
  return { signature, compressionMethod, fileName };
}

function assertWellFormedXml(xml: string, label: string): Document {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, "application/xml");
  const parseError = doc.querySelector("parsererror");
  if (parseError) {
    throw new Error(`${label} is not well-formed XML: ${parseError.textContent}`);
  }
  return doc;
}

describe("hwpxBuilder (KS X 6101 / OWPML)", () => {
  it("places uncompressed STORE mimetype as the very first ZIP entry and includes all required OWPML XML parts", async () => {
    const plan = createSampleFieldTripPlan();
    const buffer = await buildHwpxBuffer(plan, "combined");

    // 1) Binary-level verification of first ZIP entry
    const firstHeader = inspectFirstZipLocalHeader(buffer);
    expect(firstHeader.signature).toBe(0x04034b50);
    expect(firstHeader.fileName).toBe("mimetype");
    expect(firstHeader.compressionMethod).toBe(0); // STORE (uncompressed)

    // 2) JSZip verification of all required package files
    const zip = await JSZip.loadAsync(buffer);
    const mimetypeContent = await zip.file("mimetype")?.async("string");
    expect(mimetypeContent).toBe(HWPX_MIMETYPE);

    const requiredXmlPaths = [
      "version.xml",
      "settings.xml",
      "META-INF/container.xml",
      "META-INF/manifest.xml",
      "Contents/content.hpf",
      "Contents/header.xml",
      "Contents/section0.xml",
    ];

    for (const path of requiredXmlPaths) {
      const file = zip.file(path);
      expect(file, `missing ${path}`).not.toBeNull();
      const xml = await file!.async("string");
      assertWellFormedXml(xml, path);
    }

    const prvText = await zip.file("Preview/PrvText.txt")?.async("string");
    expect(prvText).toContain("국립과천과학관");
    expect(prvText).toContain("Google Maps");
  });

  it("safely escapes &, <, >, quotes and splits multiline text into valid XML paragraphs", async () => {
    const plan = createSampleFieldTripPlan();
    plan.document.title = "5학년 <과학 & 안전> \"특별\" 체험학습's 계획";
    plan.document.purpose = "첫째 줄 <안전> & 탐구\n둘째 줄 \"질서\" 실천";

    const buffer = await buildHwpxBuffer(plan, "plan");
    const zip = await JSZip.loadAsync(buffer);
    const sectionXml = await zip.file("Contents/section0.xml")!.async("string");

    assertWellFormedXml(sectionXml, "Contents/section0.xml");
    expect(sectionXml).toContain("&lt;과학 &amp; 안전&gt;");
    expect(sectionXml).toContain("&quot;특별&quot;");
    expect(sectionXml).toContain("둘째 줄 &quot;질서&quot; 실천");
  });

  it("generates exact table column widths summing to BODY_WIDTH (48190) and inserts pageBreak in combined mode", () => {
    const plan = createSampleFieldTripPlan();
    const combinedXml = buildSection0Xml(plan, "combined");
    const doc = assertWellFormedXml(combinedXml, "combined section0.xml");

    // Combined mode must have a page break before parent notice
    expect(combinedXml).toContain('pageBreak="1"');

    // Verify every table row's cellSz width sums to exactly BODY_WIDTH (48190)
    const tables = Array.from(doc.getElementsByTagName("hp:tbl"));
    expect(tables.length).toBeGreaterThanOrEqual(5);

    for (const tbl of tables) {
      const rows = Array.from(tbl.getElementsByTagName("hp:tr"));
      for (const row of rows) {
        const cellSizes = Array.from(row.getElementsByTagName("hp:cellSz"));
        const widthSum = cellSizes.reduce(
          (sum, el) => sum + Number(el.getAttribute("width") || 0),
          0
        );
        expect(widthSum).toBe(BODY_WIDTH);
      }
    }

    // Notice-only mode should also be valid XML without plan sections
    const noticeXml = buildSection0Xml(plan, "notice");
    assertWellFormedXml(noticeXml, "notice section0.xml");
    expect(noticeXml).toContain("참가 동의서");
    expect(noticeXml).toContain("절   취   선");

    // Page footer autoNum & approval box must be present in plan mode
    expect(combinedXml).toContain("<hp:footer");
    expect(combinedXml).toContain('numType="PAGE"');
    expect(combinedXml).toContain("결 재");
  });

  it("generates well-formed XML and exact BODY_WIDTH tables for all 4 supplementary official .hwpx forms and overnight multi-day plans", async () => {
    const plan = createSampleFieldTripPlan();
    plan.meta.tripDuration = "1박 2일";
    plan.meta.tripDays = 2;
    plan.meta.waypoints = [{ id: "wp1", day: 2, placeName: "서울대공원" }];
    plan.safety.overnightSafety = {
      accommodationName: "과천 지정 숙소",
      curfewTime: "22:00",
      nightPatrolPlan: "2인 1조 순찰",
      fireEvacuationNote: "비상구 사전 확인",
    };

    const modes = [
      "plan",
      "pre_visit",
      "bus_check",
      "settlement",
      "bus_roster",
      "worksheet",
      "bilingual_notice",
      "safety_cards",
    ] as const;
    for (const mode of modes) {
      const buffer = await buildHwpxBuffer(plan, mode, { bilingualLang: "en" });
      const firstHeader = inspectFirstZipLocalHeader(buffer);
      expect(firstHeader.fileName).toBe("mimetype");
      expect(firstHeader.compressionMethod).toBe(0);

      const zip = await JSZip.loadAsync(buffer);
      const sectionXml = await zip.file("Contents/section0.xml")!.async("string");
      const doc = assertWellFormedXml(sectionXml, `${mode} section0.xml`);

      const tables = Array.from(doc.getElementsByTagName("hp:tbl"));
      expect(tables.length).toBeGreaterThanOrEqual(1);
      for (const tbl of tables) {
        const rows = Array.from(tbl.getElementsByTagName("hp:tr"));
        for (const row of rows) {
          const cellSizes = Array.from(row.getElementsByTagName("hp:cellSz"));
          const widthSum = cellSizes.reduce(
            (sum, el) => sum + Number(el.getAttribute("width") || 0),
            0
          );
          expect(widthSum).toBe(BODY_WIDTH);
        }
      }
    }
  });
});
