import JSZip from "jszip";
import { BODY_WIDTH } from "./builders/xmlPrimitives";
import { HWPX_MIMETYPE } from "./hwpxBuilder";

export interface HwpxValidationReport {
  valid: boolean;
  errors: string[];
  tableCount: number;
  maxTableHeight: number;
  uniqueParagraphIds: number;
  uniqueTableIds: number;
}

const REQUIRED_XML_PARTS = [
  "version.xml",
  "settings.xml",
  "META-INF/container.xml",
  "META-INF/manifest.xml",
  "Contents/content.hpf",
  "Contents/header.xml",
  "Contents/section0.xml",
];

/**
 * Performs comprehensive KS X 6101 (OWPML) compliance validation on a generated .hwpx buffer:
 * 1) Binary local file header check: first entry is uncompressed (STORE) `mimetype`
 * 2) Exact mimetype content `application/hwp+zip`
 * 3) All 7 required XML parts exist and parse cleanly via DOMParser
 * 4) Every <hp:tbl> row sums to exact BODY_WIDTH (48190 HWPUNIT)
 * 5) Every paragraph and table `id` is unique within section0.xml
 */
export async function validateHwpxPackage(
  bytes: Uint8Array
): Promise<HwpxValidationReport> {
  const errors: string[] = [];

  if (bytes.byteLength < 64) {
    return {
      valid: false,
      errors: ["HWPX buffer is too small to be a valid ZIP archive."],
      tableCount: 0,
      maxTableHeight: 0,
      uniqueParagraphIds: 0,
      uniqueTableIds: 0,
    };
  }

  // 1) Raw ZIP header inspection
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const sig = view.getUint32(0, true);
  const method = view.getUint16(8, true);
  const nameLen = view.getUint16(26, true);
  const firstEntryName = new TextDecoder().decode(bytes.slice(30, 30 + nameLen));

  if (sig !== 0x04034b50) {
    errors.push(`Invalid ZIP signature: 0x${sig.toString(16)}`);
  }
  if (firstEntryName !== "mimetype") {
    errors.push(`First ZIP entry must be 'mimetype', got '${firstEntryName}'`);
  }
  if (method !== 0) {
    errors.push(`mimetype entry must use STORE (0), got compression method ${method}`);
  }

  // 2) Load via JSZip & verify XML parts
  const zip = await JSZip.loadAsync(bytes);
  const mimeText = await zip.file("mimetype")?.async("string");
  if (mimeText !== HWPX_MIMETYPE) {
    errors.push(`mimetype content mismatch: expected '${HWPX_MIMETYPE}', got '${mimeText}'`);
  }

  const parser = new DOMParser();
  let sectionDoc: Document | null = null;

  for (const part of REQUIRED_XML_PARTS) {
    const entry = zip.file(part);
    if (!entry) {
      errors.push(`Missing required OWPML part: ${part}`);
      continue;
    }
    const xml = await entry.async("string");
    const doc = parser.parseFromString(xml, "application/xml");
    const parseErr = doc.querySelector("parsererror");
    if (parseErr) {
      errors.push(`Malformed XML in ${part}: ${parseErr.textContent?.slice(0, 120)}`);
    } else if (part === "Contents/section0.xml") {
      sectionDoc = doc;
    }
  }

  let tableCount = 0;
  let maxTableHeight = 0;
  const paraIds = new Set<string>();
  const tableIds = new Set<string>();

  if (sectionDoc) {
    const paragraphs = Array.from(sectionDoc.getElementsByTagName("hp:p"));
    for (const p of paragraphs) {
      const id = p.getAttribute("id") || "";
      if (!id) {
        errors.push("Found <hp:p> missing id attribute");
      } else if (paraIds.has(id)) {
        errors.push(`Duplicate paragraph id detected: ${id}`);
      } else {
        paraIds.add(id);
      }
    }

    const tables = Array.from(sectionDoc.getElementsByTagName("hp:tbl"));
    tableCount = tables.length;
    for (const tbl of tables) {
      const tid = tbl.getAttribute("id") || "";
      if (!tid) {
        errors.push("Found <hp:tbl> missing id attribute");
      } else if (tableIds.has(tid)) {
        errors.push(`Duplicate table id detected: ${tid}`);
      } else {
        tableIds.add(tid);
      }

      const szEl = Array.from(tbl.children).find((el) => el.tagName === "hp:sz");
      const tblHeight = Number(szEl?.getAttribute("height") || 0);
      if (tblHeight > maxTableHeight) maxTableHeight = tblHeight;

      const rows = Array.from(tbl.getElementsByTagName("hp:tr"));
      for (const row of rows) {
        const cellSizes = Array.from(row.getElementsByTagName("hp:cellSz"));
        const widthSum = cellSizes.reduce(
          (acc, el) => acc + Number(el.getAttribute("width") || 0),
          0
        );
        if (widthSum !== BODY_WIDTH) {
          errors.push(
            `Table ${tid} row width sum ${widthSum} !== BODY_WIDTH (${BODY_WIDTH})`
          );
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    tableCount,
    maxTableHeight,
    uniqueParagraphIds: paraIds.size,
    uniqueTableIds: tableIds.size,
  };
}
