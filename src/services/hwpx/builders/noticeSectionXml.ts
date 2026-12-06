import type { FieldTripPlan } from "../../../types/fieldTrip";
import { calculateBudgetSummary, formatKrw } from "../../budgetCalculator";
import {
  buildMultilineParagraphs,
  buildParagraph,
  buildSecPrParagraph,
  buildTable,
  type TableRowSpec,
  type XmlIdGenerator,
} from "./xmlPrimitives";

export function buildNoticeBodyFragments(
  plan: FieldTripPlan,
  ids: XmlIdGenerator,
  options: { includeSecPr: boolean; pageBreakBefore: boolean }
): string[] {
  const parts: string[] = [];
  const schoolLabel = plan.meta.schoolName || "○○학교";
  const summary = calculateBudgetSummary(
    plan.budgetItems,
    plan.meta.studentCount,
    plan.meta.teacherCount,
    plan.roundUpTo100
  );

  const headerLine = `${schoolLabel} 가정통신문`;
  if (options.includeSecPr) {
    parts.push(buildSecPrParagraph(ids, headerLine, 7, 1));
  } else {
    parts.push(
      buildParagraph(ids, headerLine, {
        charPrId: 7,
        paraPrId: 1,
        pageBreak: options.pageBreakBefore,
      })
    );
  }

  parts.push(
    buildParagraph(ids, plan.parentNotice.headline, { charPrId: 2, paraPrId: 1 })
  );

  // Greeting
  parts.push(
    buildMultilineParagraphs(ids, plan.parentNotice.greeting, {
      charPrId: 0,
      paraPrId: 0,
    })
  );

  // Summary Table
  parts.push(buildParagraph(ids, "1. 현장체험학습 운영 개요", { charPrId: 3, paraPrId: 3 }));
  const summaryRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [{ text: "구분" }, { text: "안내 내용" }],
    },
    ...plan.parentNotice.summaryItems.map((item) => ({
      cells: [
        { text: item.label, borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: item.value },
      ],
    })),
    {
      cells: [
        { text: "산출 예상경비", borderFillId: 4, charPrId: 4, paraPrId: 7 },
        {
          text: `학생 1인당 ${formatKrw(summary.perStudentCost)} (총 예산 ${formatKrw(summary.totalBudget)} 중 학교지원금 ${formatKrw(summary.schoolSupport)} 제외)`,
          borderFillId: 4,
          charPrId: 1,
        },
      ],
    },
  ];
  parts.push(buildTable(ids, [24, 76], summaryRows));

  // Preparations
  parts.push(buildParagraph(ids, "2. 준비물 및 복장 안내", { charPrId: 3, paraPrId: 3 }));
  plan.parentNotice.preparationItems.forEach((item) => {
    parts.push(
      buildMultilineParagraphs(ids, `○ ${item}`, { charPrId: 0, paraPrId: 6 })
    );
  });

  // Safety notice
  parts.push(buildParagraph(ids, "3. 안전 및 건강 관리 안내", { charPrId: 3, paraPrId: 3 }));
  parts.push(
    buildMultilineParagraphs(ids, plan.parentNotice.safetyNotice, {
      charPrId: 0,
      paraPrId: 0,
    })
  );

  // Date & Principal sign-off
  parts.push(
    buildParagraph(ids, plan.meta.tripDate.replace(/-/g, ". ") + ".", {
      charPrId: 0,
      paraPrId: 2,
    })
  );
  parts.push(
    buildParagraph(ids, `${schoolLabel}장`, {
      charPrId: 1,
      paraPrId: 1,
    })
  );

  // Cut line
  parts.push(
    buildParagraph(
      ids,
      "----------------------------------- 절   취   선 -----------------------------------",
      { charPrId: 6, paraPrId: 1 }
    )
  );

  // Consent form
  parts.push(
    buildParagraph(
      ids,
      `${plan.meta.grade} 현장체험학습(${plan.meta.placeName}) 참가 동의서`,
      { charPrId: 3, paraPrId: 1 }
    )
  );
  parts.push(
    buildParagraph(
      ids,
      `제출 기한: ${plan.parentNotice.consentDeadline}`,
      { charPrId: 6, paraPrId: 2 }
    )
  );

  const consentRows: TableRowSpec[] = [
    {
      cells: [
        { text: "학년 / 반 / 번호", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: `${plan.meta.grade}      반      번` },
        { text: "학생 성명", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: "" },
      ],
    },
    {
      cells: [
        { text: "참가 여부", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: "[   ] 참가함      [   ] 불참함 (사유:                        )", colSpan: 3 },
      ],
    },
    {
      cells: [
        { text: "건강·알레르기\n특이사항", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text: "멀미 / 식품 알레르기 / 복용약 등 특이사항 기재:\n ",
          colSpan: 3,
        },
      ],
    },
    {
      cells: [
        { text: "비상 연락처", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: "보호자 성명:                 (서명)", colSpan: 1 },
        { text: "연락처", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: "010 -          -" },
      ],
    },
  ];
  parts.push(buildTable(ids, [20, 32, 18, 30], consentRows));

  parts.push(
    buildParagraph(
      ids,
      `위 학생의 ${plan.meta.placeName} 현장체험학습 참가 및 안전 지도 사항에 동의합니다.`,
      { charPrId: 0, paraPrId: 1 }
    )
  );
  parts.push(
    buildParagraph(ids, `${schoolLabel}장 귀하`, { charPrId: 1, paraPrId: 2 })
  );

  return parts;
}
