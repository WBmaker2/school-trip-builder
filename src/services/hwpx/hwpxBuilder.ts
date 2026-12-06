import JSZip from "jszip";
import type { FieldTripPlan, HwpxExportMode } from "../../types/fieldTrip";
import { calculateBudgetSummary, calculateItemSubtotal, formatKrw } from "../budgetCalculator";
import { buildNoticeBodyFragments } from "./builders/noticeSectionXml";
import { buildPlanBodyFragments } from "./builders/planSectionXml";
import {
  buildSectionCloseTag,
  buildSectionOpenTag,
  createXmlIdGenerator,
} from "./builders/xmlPrimitives";
import {
  buildContainerXml,
  buildManifestXml,
  buildSettingsXml,
  buildVersionXml,
} from "./templates/containerXml";
import { buildContentHpf } from "./templates/contentHpf";
import { buildHeaderXml } from "./templates/headerXml";
import { sanitizeFilenameSegment } from "./xmlEscape";

export const HWPX_MIMETYPE = "application/hwp+zip";

export function buildSection0Xml(plan: FieldTripPlan, mode: HwpxExportMode): string {
  const ids = createXmlIdGenerator();
  const fragments: string[] = [];

  if (mode === "plan") {
    fragments.push(...buildPlanBodyFragments(plan, ids, true));
  } else if (mode === "notice") {
    fragments.push(
      ...buildNoticeBodyFragments(plan, ids, {
        includeSecPr: true,
        pageBreakBefore: false,
      })
    );
  } else {
    fragments.push(...buildPlanBodyFragments(plan, ids, true));
    fragments.push(
      ...buildNoticeBodyFragments(plan, ids, {
        includeSecPr: false,
        pageBreakBefore: true,
      })
    );
  }

  return [buildSectionOpenTag(), ...fragments, buildSectionCloseTag()].join("\n");
}

export function buildPlainTextDocument(plan: FieldTripPlan, mode: HwpxExportMode): string {
  const lines: string[] = [];
  const summary = calculateBudgetSummary(
    plan.budgetItems,
    plan.meta.studentCount,
    plan.meta.teacherCount,
    plan.roundUpTo100
  );

  if (mode === "plan" || mode === "combined") {
    lines.push(`[${plan.document.title}]`);
    lines.push(
      `일시: ${plan.meta.tripDate} (${plan.meta.startTime}~${plan.meta.endTime}) | 장소: ${plan.meta.placeName}`
    );
    lines.push(
      `대상: ${plan.meta.schoolLevel} ${plan.meta.grade} 학생 ${plan.meta.studentCount}명, 인솔교사 ${plan.meta.teacherCount}명 (버스 ${plan.meta.busCount}대)`
    );
    lines.push("");
    lines.push("1. 목적");
    lines.push(`  가. ${plan.document.purpose}`);
    lines.push("");
    lines.push("2. 운영 방침");
    plan.document.policies.forEach((p, idx) => lines.push(`  ${idx + 1}) ${p}`));
    lines.push("");
    lines.push("3. 세부 일정");
    plan.schedule.forEach((s) =>
      lines.push(`  - [${s.timeRange}] ${s.activity} (${s.location} / ${s.leadRole}) — 안전: ${s.safetyNote}`)
    );
    lines.push("");
    lines.push("4. 안전 및 응급 매뉴얼");
    lines.push(`  - 주소: ${plan.safety.venueAddress}`);
    plan.safety.busParking.forEach((b) =>
      lines.push(`  - 대형버스 주차: ${b.name} (${b.detail})`)
    );
    plan.safety.emergencyHospitals.forEach((h) =>
      lines.push(`  - 인근 응급실: ${h.name} (${h.detail} / ${h.distanceOrNote})`)
    );
    lines.push(`  - 우천 대책: ${plan.safety.rainyDayPlan}`);
    lines.push("");
    lines.push("5. 소요 예산 산출");
    plan.budgetItems.forEach((b) =>
      lines.push(
        `  - [${b.category}] ${b.itemName}: ${b.unitPrice.toLocaleString("ko-KR")}원 × ${b.quantity}${b.unit} = ${calculateItemSubtotal(b).toLocaleString("ko-KR")}원 (${b.isSchoolFunded ? "학교지원" : "수익자부담"})`
      )
    );
    lines.push(
      `  => 총 예산 ${formatKrw(summary.totalBudget)} / 학교지원 ${formatKrw(summary.schoolSupport)} / 1인당 수익자부담 ${formatKrw(summary.perStudentCost)}`
    );
    if (plan.citations.maps.length > 0) {
      lines.push("");
      lines.push("출처: Google Maps");
      plan.citations.maps.forEach((c) => lines.push(`  - ${c.name}: ${c.url}`));
    }
  }

  if (mode === "combined") {
    lines.push("\n========================================\n");
  }

  if (mode === "notice" || mode === "combined") {
    lines.push(`[${plan.parentNotice.headline}]`);
    lines.push(plan.parentNotice.greeting);
    lines.push("");
    plan.parentNotice.summaryItems.forEach((item) =>
      lines.push(`• ${item.label}: ${item.value}`)
    );
    lines.push(`• 산출 예상 경비: 1인당 ${formatKrw(summary.perStudentCost)}`);
    lines.push("");
    lines.push("[준비물]");
    plan.parentNotice.preparationItems.forEach((item) => lines.push(`- ${item}`));
    lines.push("");
    lines.push("[안전 안내]");
    lines.push(plan.parentNotice.safetyNotice);
    lines.push(`제출 기한: ${plan.parentNotice.consentDeadline}`);
  }

  return lines.join("\n");
}

export function getHwpxFilename(plan: FieldTripPlan, mode: HwpxExportMode): string {
  const place = sanitizeFilenameSegment(plan.meta.placeName);
  const grade = sanitizeFilenameSegment(plan.meta.grade);
  const modeLabel =
    mode === "plan"
      ? "기본계획서_안전예산"
      : mode === "notice"
        ? "가정통신문_참가동의서"
        : "통합기안패키지";
  return `현장체험학습_${modeLabel}_${grade}_${place}.hwpx`;
}

/**
 * Generates a standards-compliant KS X 6101 (OWPML) .hwpx ZIP buffer.
 * Guarantees `mimetype` is the very first uncompressed (STORE) entry.
 */
export async function buildHwpxBuffer(
  plan: FieldTripPlan,
  mode: HwpxExportMode
): Promise<Uint8Array> {
  const zip = new JSZip();

  // ⚠️ CRITICAL: mimetype must be the first ZIP entry and stored uncompressed (STORE)
  zip.file("mimetype", HWPX_MIMETYPE, { compression: "STORE" });

  const title =
    mode === "notice"
      ? plan.parentNotice.headline
      : plan.document.title;

  zip.file("version.xml", buildVersionXml(), { compression: "DEFLATE" });
  zip.file("settings.xml", buildSettingsXml(), { compression: "DEFLATE" });
  zip.file("META-INF/container.xml", buildContainerXml(), { compression: "DEFLATE" });
  zip.file("META-INF/manifest.xml", buildManifestXml(), { compression: "DEFLATE" });
  zip.file("Contents/content.hpf", buildContentHpf(title, plan.updatedAt), {
    compression: "DEFLATE",
  });
  zip.file("Contents/header.xml", buildHeaderXml(), { compression: "DEFLATE" });
  zip.file("Contents/section0.xml", buildSection0Xml(plan, mode), {
    compression: "DEFLATE",
  });
  zip.file("Preview/PrvText.txt", buildPlainTextDocument(plan, mode), {
    compression: "DEFLATE",
  });

  return zip.generateAsync({
    type: "uint8array",
    mimeType: HWPX_MIMETYPE,
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
}

export async function downloadHwpxFile(
  plan: FieldTripPlan,
  mode: HwpxExportMode
): Promise<string> {
  const bytes = await buildHwpxBuffer(plan, mode);
  const buffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  const blob = new Blob([buffer], { type: HWPX_MIMETYPE });
  const filename = getHwpxFilename(plan, mode);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
