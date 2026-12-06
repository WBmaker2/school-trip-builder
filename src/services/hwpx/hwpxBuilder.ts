import JSZip from "jszip";
import type {
  FieldTripPlan,
  HwpxExportMode,
  NoticeLanguage,
} from "../../types/fieldTrip";
import { calculateBudgetSummary, calculateItemSubtotal, formatKrw } from "../budgetCalculator";
import { calculateSettlementSummary } from "../settlementCalculator";
import { buildBilingualNoticeBodyFragments } from "./builders/bilingualNoticeSectionXml";
import { buildBusCheckBodyFragments } from "./builders/busCheckSectionXml";
import { buildBusRosterBodyFragments } from "./builders/busRosterSectionXml";
import { buildCouncilAgendaBodyFragments } from "./builders/councilAgendaSectionXml";
import {
  buildEdufineBudgetBodyFragments,
  buildEdufineCopyText,
} from "./builders/edufineBudgetSectionXml";
import { buildNoticeBodyFragments } from "./builders/noticeSectionXml";
import { buildPlanBodyFragments } from "./builders/planSectionXml";
import { buildPreVisitBodyFragments } from "./builders/preVisitSectionXml";
import { buildSafetyCardBodyFragments } from "./builders/safetyCardSectionXml";
import { buildSettlementBodyFragments } from "./builders/settlementSectionXml";
import { buildWorksheetBodyFragments } from "./builders/worksheetSectionXml";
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

export interface HwpxBuildOptions {
  bilingualLang?: NoticeLanguage;
}

export function buildSection0Xml(
  plan: FieldTripPlan,
  mode: HwpxExportMode,
  options?: HwpxBuildOptions
): string {
  const ids = createXmlIdGenerator();
  const fragments: string[] = [];

  switch (mode) {
    case "plan":
      fragments.push(...buildPlanBodyFragments(plan, ids, true));
      break;
    case "notice":
      fragments.push(
        ...buildNoticeBodyFragments(plan, ids, {
          includeSecPr: true,
          pageBreakBefore: false,
        })
      );
      break;
    case "pre_visit":
      fragments.push(...buildPreVisitBodyFragments(plan, ids));
      break;
    case "bus_check":
      fragments.push(...buildBusCheckBodyFragments(plan, ids));
      break;
    case "settlement":
      fragments.push(...buildSettlementBodyFragments(plan, ids));
      break;
    case "bus_roster":
      fragments.push(...buildBusRosterBodyFragments(plan, ids));
      break;
    case "worksheet":
      fragments.push(...buildWorksheetBodyFragments(plan, ids));
      break;
    case "bilingual_notice":
      fragments.push(
        ...buildBilingualNoticeBodyFragments(
          plan,
          ids,
          options?.bilingualLang ?? "en"
        )
      );
      break;
    case "safety_cards":
      fragments.push(...buildSafetyCardBodyFragments(plan, ids));
      break;
    case "council_agenda":
      fragments.push(...buildCouncilAgendaBodyFragments(plan, ids));
      break;
    case "edufine_budget":
      fragments.push(...buildEdufineBudgetBodyFragments(plan, ids));
      break;
    case "combined":
    default:
      fragments.push(...buildPlanBodyFragments(plan, ids, true));
      fragments.push(
        ...buildNoticeBodyFragments(plan, ids, {
          includeSecPr: false,
          pageBreakBefore: true,
        })
      );
      break;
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

  if (mode === "pre_visit") {
    lines.push(`[${plan.meta.grade} 현장체험학습(${plan.meta.placeName}) 사전답사 보고서]`);
    lines.push(`주소: ${plan.safety.venueAddress}`);
    lines.push(`운영·휴무: ${plan.venueSummary.operatingHours} / ${plan.venueSummary.closedDays}`);
    plan.safety.busParking.forEach((b) => lines.push(`- 대형버스 주차: ${b.name} (${b.detail})`));
    plan.safety.emergencyHospitals.forEach((h) => lines.push(`- 인근 응급실: ${h.name} (${h.distanceOrNote})`));
    return lines.join("\n");
  }

  if (mode === "bus_check") {
    lines.push(`[${plan.meta.grade} 현장체험학습 전세버스 출발 전 안전점검표]`);
    lines.push(`운행일: ${plan.meta.tripDate} | 목적지: ${plan.meta.placeName} | 전세버스 ${plan.meta.busCount}대`);
    return lines.join("\n");
  }

  if (mode === "settlement") {
    const settlement = calculateSettlementSummary(
      plan.budgetItems,
      plan.meta.studentCount,
      plan.meta.teacherCount,
      plan.roundUpTo100
    );
    lines.push(`[${plan.meta.grade} 현장체험학습(${plan.meta.placeName}) 결과보고서 및 정산서]`);
    lines.push(
      `예산 총액: ${formatKrw(settlement.plannedTotal)} / 실집행액: ${formatKrw(settlement.actualTotal)} / 잔액: ${formatKrw(settlement.totalBalance)}`
    );
    lines.push(
      `1인당 징수액: ${formatKrw(settlement.perStudentCollected)} / 1인당 정산(환불)액: ${formatKrw(settlement.perStudentRefund)}`
    );
    return lines.join("\n");
  }

  if (mode === "bus_roster") {
    lines.push(`[${plan.meta.grade} 현장체험학습(${plan.meta.placeName}) 호차별 배차·인원 점검표]`);
    (plan.busAssignments ?? []).forEach((b) => {
      lines.push(`- ${b.busNumber}호차: ${b.classLabels} (학생 ${b.studentCount}명, 교사 ${b.teacherCount}명)`);
    });
    return lines.join("\n");
  }

  if (mode === "worksheet") {
    lines.push(`[${plan.meta.placeName} 학생용 현장체험학습 탐구 활동지]`);
    lines.push(`대상: ${plan.meta.schoolLevel} ${plan.meta.grade} | 일시: ${plan.meta.tripDate}`);
    return lines.join("\n");
  }

  if (mode === "bilingual_notice") {
    lines.push(`[${plan.meta.schoolName || "○○학교"} 다국어 병기 가정통신문]`);
    lines.push(plan.parentNotice.headline);
    return lines.join("\n");
  }

  if (mode === "safety_cards") {
    lines.push(`[${plan.meta.schoolName || "○○학교"} A4 8분할 학생 안전카드]`);
    lines.push(`장소: ${plan.meta.placeName} | 일시: ${plan.meta.tripDate}`);
    return lines.join("\n");
  }

  if (mode === "council_agenda") {
    lines.push(
      `[학교운영위원회 심의 안건서: ${plan.meta.grade} 현장체험학습(${plan.meta.placeName})]`
    );
    lines.push(
      `총 예산 ${formatKrw(summary.totalBudget)} / 학교지원 ${formatKrw(summary.schoolSupport)} / 학생 1인당 ${formatKrw(summary.perStudentCost)}`
    );
    return lines.join("\n");
  }

  if (mode === "edufine_budget") {
    return buildEdufineCopyText(plan);
  }

  if (mode === "plan" || mode === "combined") {
    lines.push(`[${plan.document.title}]`);
    lines.push(
      `일시: ${plan.meta.tripDate} [${plan.meta.tripDuration ?? "당일"}] (${plan.meta.startTime}~${plan.meta.endTime}) | 장소: ${plan.meta.placeName}`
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
      lines.push(
        `  - [${(plan.meta.tripDays ?? 1) > 1 ? `${s.day ?? 1}일차 ` : ""}${s.timeRange}] ${s.activity} (${s.location} / ${s.leadRole}) — 안전: ${s.safetyNote}`
      )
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

export function getHwpxFilename(
  plan: FieldTripPlan,
  mode: HwpxExportMode,
  options?: HwpxBuildOptions
): string {
  const place = sanitizeFilenameSegment(plan.meta.placeName);
  const grade = sanitizeFilenameSegment(plan.meta.grade);
  const langSuffix = options?.bilingualLang ? `_${options.bilingualLang}` : "";
  const modeLabels: Record<HwpxExportMode, string> = {
    plan: "기본계획서_안전예산",
    notice: "가정통신문_참가동의서",
    combined: "통합기안패키지",
    pre_visit: "사전답사보고서",
    bus_check: "전세버스_안전점검표",
    settlement: "결과보고서_정산서",
    bus_roster: "호차별_배차인원점검표",
    worksheet: "학생_탐구활동지",
    bilingual_notice: `다국어병기_가정통신문${langSuffix}`,
    safety_cards: "학생안전카드_8분할",
    council_agenda: "학운위_심의안건서",
    edufine_budget: "에듀파인_산출기초서",
  };
  return `현장체험학습_${modeLabels[mode]}_${grade}_${place}.hwpx`;
}

function getDocumentTitle(plan: FieldTripPlan, mode: HwpxExportMode): string {
  switch (mode) {
    case "notice":
      return plan.parentNotice.headline;
    case "pre_visit":
      return `${plan.meta.grade} 현장체험학습 사전답사 보고서`;
    case "bus_check":
      return `${plan.meta.grade} 전세버스 출발 전 안전점검표`;
    case "settlement":
      return `${plan.meta.grade} 현장체험학습 결과보고서 및 정산서`;
    case "bus_roster":
      return `${plan.meta.grade} 호차별 배차 및 인원 점검표`;
    case "worksheet":
      return `${plan.meta.placeName} 학생용 현장 탐구 활동지`;
    case "bilingual_notice":
      return `${plan.meta.schoolName || "○○학교"} 다국어 병기 가정통신문`;
    case "safety_cards":
      return `${plan.meta.grade} 현장체험학습 학생 안전카드 (A4 8분할)`;
    case "council_agenda":
      return `${plan.meta.grade} 현장체험학습 학교운영위원회 심의 안건서`;
    case "edufine_budget":
      return `${plan.meta.grade} 현장체험학습 K-에듀파인 산출기초서`;
    default:
      return plan.document.title;
  }
}

/**
 * Generates a standards-compliant KS X 6101 (OWPML) .hwpx ZIP buffer.
 * Guarantees `mimetype` is the very first uncompressed (STORE) entry.
 */
export async function buildHwpxBuffer(
  plan: FieldTripPlan,
  mode: HwpxExportMode,
  options?: HwpxBuildOptions
): Promise<Uint8Array> {
  const zip = new JSZip();

  // ⚠️ CRITICAL: mimetype must be the first ZIP entry and stored uncompressed (STORE)
  zip.file("mimetype", HWPX_MIMETYPE, { compression: "STORE" });

  const title = getDocumentTitle(plan, mode);

  zip.file("version.xml", buildVersionXml(), { compression: "DEFLATE" });
  zip.file("settings.xml", buildSettingsXml(), { compression: "DEFLATE" });
  zip.file("META-INF/container.xml", buildContainerXml(), { compression: "DEFLATE" });
  zip.file("META-INF/manifest.xml", buildManifestXml(), { compression: "DEFLATE" });
  zip.file("Contents/content.hpf", buildContentHpf(title, plan.updatedAt), {
    compression: "DEFLATE",
  });
  zip.file("Contents/header.xml", buildHeaderXml(), { compression: "DEFLATE" });
  zip.file("Contents/section0.xml", buildSection0Xml(plan, mode, options), {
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
  mode: HwpxExportMode,
  options?: HwpxBuildOptions
): Promise<string> {
  const bytes = await buildHwpxBuffer(plan, mode, options);
  const buffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  const blob = new Blob([buffer], { type: HWPX_MIMETYPE });
  const filename = getHwpxFilename(plan, mode, options);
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
