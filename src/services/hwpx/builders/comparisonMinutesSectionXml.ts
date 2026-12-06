import JSZip from "jszip";
import type { VenueComparisonReport } from "../../../types/comparison";
import { formatKrw } from "../../budgetCalculator";
import {
  buildContainerXml,
  buildManifestXml,
  buildSettingsXml,
  buildVersionXml,
} from "../templates/containerXml";
import { buildContentHpf } from "../templates/contentHpf";
import { buildHeaderXml } from "../templates/headerXml";
import { sanitizeFilenameSegment } from "../xmlEscape";
import {
  buildApprovalBoxTable,
  buildMultilineParagraphs,
  buildParagraph,
  buildSecPrParagraph,
  buildSectionCloseTag,
  buildSectionOpenTag,
  buildTable,
  createXmlIdGenerator,
  type TableRowSpec,
} from "./xmlPrimitives";

const HWPX_MIMETYPE = "application/hwp+zip";

/**
 * Builds "현장체험학습 장소 선정 학년 협의록" full section0.xml document.
 */
export function buildComparisonMinutesSection0Xml(
  report: VenueComparisonReport
): string {
  const ids = createXmlIdGenerator();
  const parts: string[] = [];
  const schoolLabel = report.schoolName || "○○학교";
  const year = report.tripDate.slice(0, 4) || String(new Date().getFullYear());
  const selected =
    report.candidates[report.selectedIndex] ?? report.candidates[0];

  const title = `${year}학년도 ${report.grade} 현장체험학습 장소 선정 학년 협의록`;

  parts.push(buildSecPrParagraph(ids, title, 2, 1));
  parts.push(
    buildParagraph(
      ids,
      `${schoolLabel}  |  대상: ${report.schoolLevel} ${report.grade} (학생 ${report.studentCount}명, 교사 ${report.teacherCount}명)`,
      { charPrId: 6, paraPrId: 1 }
    )
  );

  const approvalBox = buildApprovalBoxTable(
    ids,
    "4step",
    "현장체험학습 후보지 비교 및 최종 장소 선정 협의"
  );
  if (approvalBox) parts.push(approvalBox);

  // 1. 협의 개요
  parts.push(buildParagraph(ids, "1. 학년 협의 개요", { charPrId: 3, paraPrId: 3 }));
  const overviewRows: TableRowSpec[] = [
    {
      cells: [
        { text: "협의 일시", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: `${year}.    .    . (    :    ~    :    )` },
        { text: "협의 장소", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: `${report.grade} 학년 연구실 (또는 협의실)` },
      ],
    },
    {
      cells: [
        { text: "체험 예정일", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: `${report.tripDate} (출발지: ${report.departureRegion || "학교"})` },
        { text: "참석 대상", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: `${report.grade} 담임교사 및 업무 담당자 (총      명)` },
      ],
    },
    {
      cells: [
        { text: "협의 안건", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text: `${year}학년도 ${report.grade} 현장체험학습 후보지(${report.candidates.map((c) => c.placeName).join(" / ")}) 비교 검토 및 최종 장소 선정`,
          colSpan: 3,
        },
      ],
    },
  ];
  parts.push(buildTable(ids, [16, 34, 16, 34], overviewRows));

  // 2. 후보지 비교 검토표
  parts.push(
    buildParagraph(ids, `2. 후보지 ${report.candidates.length}곳 비교 검토 결과`, {
      charPrId: 3,
      paraPrId: 3,
    })
  );

  const colCount = report.candidates.length;
  const candidateRatio = Math.floor(82 / colCount);
  const remainderRatio = 82 - candidateRatio * colCount;
  const colRatios = [
    18,
    ...report.candidates.map((_, idx) =>
      idx === colCount - 1 ? candidateRatio + remainderRatio : candidateRatio
    ),
  ];

  const comparisonRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [
        { text: "검토 항목" },
        ...report.candidates.map((c, idx) => ({
          text: `${idx + 1}안. ${c.placeName}${idx === report.selectedIndex ? " ★선정" : ""}`,
        })),
      ],
    },
    {
      cells: [
        { text: "소재지(주소)", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        ...report.candidates.map((c) => ({ text: c.regionOrAddress })),
      ],
    },
    {
      cells: [
        { text: "학생 단체 입장료", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        ...report.candidates.map((c) => ({
          text: `${c.studentGroupFee === 0 ? "무료(0원)" : formatKrw(c.studentGroupFee)} (교사 ${c.teacherFreeAdmission ? "무료" : "유료"})`,
          paraPrId: 7,
        })),
      ],
    },
    {
      cells: [
        { text: "예상 1인당 경비", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        ...report.candidates.map((c, idx) => ({
          text: formatKrw(c.estimatedPerStudentCost),
          borderFillId: idx === report.selectedIndex ? 4 : 2,
          charPrId: idx === report.selectedIndex ? 4 : 1,
          paraPrId: 9,
        })),
      ],
    },
    {
      cells: [
        { text: "정기 휴무일", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        ...report.candidates.map((c) => ({ text: c.closedDays })),
      ],
    },
    {
      cells: [
        { text: "대형버스 주차", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        ...report.candidates.map((c) => ({
          text: `[${c.busAccessRating}] ${c.busParkingNote}`,
        })),
      ],
    },
    {
      cells: [
        { text: "인근 응급실", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        ...report.candidates.map((c) => ({ text: c.nearestHospital })),
      ],
    },
    {
      cells: [
        { text: "우천 대응성", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        ...report.candidates.map((c) => ({
          text: c.rainyDaySuitability,
          paraPrId: 7,
        })),
      ],
    },
    {
      cells: [
        { text: "교육과정 연계", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        ...report.candidates.map((c) => ({ text: c.curriculumLink })),
      ],
    },
    {
      cells: [
        { text: "주요 장점", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        ...report.candidates.map((c) => ({
          text: c.pros.map((p) => `• ${p}`).join("\n"),
        })),
      ],
    },
    {
      cells: [
        { text: "유의·단점", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        ...report.candidates.map((c) => ({
          text: c.cons.map((cn) => `• ${cn}`).join("\n"),
        })),
      ],
    },
  ];
  parts.push(buildTable(ids, colRatios, comparisonRows));

  // 3. 최종 선정 결과 및 사유
  parts.push(
    buildParagraph(ids, "3. 최종 선정 장소 및 협의 사유", {
      charPrId: 3,
      paraPrId: 3,
    })
  );
  const selectionRows: TableRowSpec[] = [
    {
      cells: [
        { text: "최종 선정 장소", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text: `${selected.placeName} (${selected.regionOrAddress}) — 예상 1인당 ${formatKrw(selected.estimatedPerStudentCost)}`,
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 8,
        },
      ],
    },
    {
      cells: [
        { text: "선정 사유", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: report.selectionReason },
      ],
    },
  ];
  parts.push(buildTable(ids, [20, 80], selectionRows, { repeatHeader: false }));

  // 4. 참석 교사 서명란
  parts.push(
    buildParagraph(ids, "4. 협의 참석 교사 확인 서명", {
      charPrId: 3,
      paraPrId: 3,
    })
  );
  const signRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [
        { text: "직위·담당" },
        { text: "성 명" },
        { text: "서 명" },
        { text: "직위·담당" },
        { text: "성 명" },
        { text: "서 명" },
      ],
    },
    {
      rowHeight: 2200,
      cells: [
        { text: "학년부장", paraPrId: 7 },
        { text: "" },
        { text: "(인)", paraPrId: 7 },
        { text: "1반 담임", paraPrId: 7 },
        { text: "" },
        { text: "(인)", paraPrId: 7 },
      ],
    },
    {
      rowHeight: 2200,
      cells: [
        { text: "2반 담임", paraPrId: 7 },
        { text: "" },
        { text: "(인)", paraPrId: 7 },
        { text: "3반 담임", paraPrId: 7 },
        { text: "" },
        { text: "(인)", paraPrId: 7 },
      ],
    },
    {
      rowHeight: 2200,
      cells: [
        { text: "4반 담임", paraPrId: 7 },
        { text: "" },
        { text: "(인)", paraPrId: 7 },
        { text: "업무 담당", paraPrId: 7 },
        { text: "" },
        { text: "(인)", paraPrId: 7 },
      ],
    },
  ];
  parts.push(buildTable(ids, [17, 17, 16, 17, 17, 16], signRows, { repeatHeader: false }));

  if (report.citations.length > 0) {
    parts.push(
      buildMultilineParagraphs(
        ids,
        `※ 참고 자료: ${report.citations.map((c) => c.title).join(", ")} (실제 계약 전 각 기관 최신 공지 재확인 필요)`,
        { charPrId: 6, paraPrId: 6 }
      )
    );
  }

  return [buildSectionOpenTag(), ...parts, buildSectionCloseTag()].join("\n");
}

function buildComparisonPlainText(report: VenueComparisonReport): string {
  const selected =
    report.candidates[report.selectedIndex] ?? report.candidates[0];
  const lines = [
    `[${report.schoolName || "○○학교"} ${report.grade} 현장체험학습 장소 선정 학년 협의록]`,
    `최종 선정 장소: ${selected.placeName} (예상 1인당 ${formatKrw(selected.estimatedPerStudentCost)})`,
    `선정 사유: ${report.selectionReason}`,
    "",
    ...report.candidates.map(
      (c, i) =>
        `${i + 1}안. ${c.placeName} | 입장료 ${formatKrw(c.studentGroupFee)} | 1인당 ${formatKrw(c.estimatedPerStudentCost)} | 버스 ${c.busAccessRating} | 우천 ${c.rainyDaySuitability}`
    ),
  ];
  return lines.join("\n");
}

export function getComparisonMinutesFilename(
  report: VenueComparisonReport
): string {
  const grade = sanitizeFilenameSegment(report.grade);
  const selected =
    report.candidates[report.selectedIndex] ?? report.candidates[0];
  const place = sanitizeFilenameSegment(selected?.placeName || "후보지");
  return `현장체험학습_학년선정_협의록_${grade}_${place}.hwpx`;
}

export async function buildComparisonMinutesHwpxBuffer(
  report: VenueComparisonReport
): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file("mimetype", HWPX_MIMETYPE, { compression: "STORE" });

  const title = `${report.grade} 현장체험학습 장소 선정 학년 협의록`;
  zip.file("version.xml", buildVersionXml(), { compression: "DEFLATE" });
  zip.file("settings.xml", buildSettingsXml(), { compression: "DEFLATE" });
  zip.file("META-INF/container.xml", buildContainerXml(), { compression: "DEFLATE" });
  zip.file("META-INF/manifest.xml", buildManifestXml(), { compression: "DEFLATE" });
  zip.file("Contents/content.hpf", buildContentHpf(title, report.generatedAt), {
    compression: "DEFLATE",
  });
  zip.file("Contents/header.xml", buildHeaderXml(), { compression: "DEFLATE" });
  zip.file("Contents/section0.xml", buildComparisonMinutesSection0Xml(report), {
    compression: "DEFLATE",
  });
  zip.file("Preview/PrvText.txt", buildComparisonPlainText(report), {
    compression: "DEFLATE",
  });

  return zip.generateAsync({
    type: "uint8array",
    mimeType: HWPX_MIMETYPE,
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
}

export async function downloadComparisonMinutesHwpx(
  report: VenueComparisonReport
): Promise<string> {
  const bytes = await buildComparisonMinutesHwpxBuffer(report);
  const buffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  const blob = new Blob([buffer], { type: HWPX_MIMETYPE });
  const filename = getComparisonMinutesFilename(report);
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
