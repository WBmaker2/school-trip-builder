import type {
  FieldTripPlan,
  NoticeLanguage,
  TranslatedParentNotice,
} from "../../../types/fieldTrip";
import { calculateBudgetSummary, formatKrw } from "../../budgetCalculator";
import { createSampleEnglishTranslation } from "../../noticeTranslator";
import {
  buildMultilineParagraphs,
  buildParagraph,
  buildSecPrParagraph,
  buildTable,
  type TableRowSpec,
  type XmlIdGenerator,
} from "./xmlPrimitives";

/**
 * Builds a bilingual (Korean + Foreign Language) Parent Notice & Consent Form (.hwpx)
 * for multicultural families.
 */
export function buildBilingualNoticeBodyFragments(
  plan: FieldTripPlan,
  ids: XmlIdGenerator,
  targetLang: NoticeLanguage = "en"
): string[] {
  const parts: string[] = [];
  const schoolLabel = plan.meta.schoolName || "○○학교";
  const translated: TranslatedParentNotice =
    plan.translatedNotices?.[targetLang] ?? createSampleEnglishTranslation(plan);

  const summary = calculateBudgetSummary(
    plan.budgetItems,
    plan.meta.studentCount,
    plan.meta.teacherCount,
    plan.roundUpTo100
  );

  // Header
  parts.push(
    buildSecPrParagraph(
      ids,
      `${schoolLabel} 가정통신문 (${translated.languageLabel} 병기)`,
      7,
      1
    )
  );
  parts.push(
    buildParagraph(ids, plan.parentNotice.headline, { charPrId: 2, paraPrId: 1 })
  );
  parts.push(
    buildParagraph(ids, translated.headline, { charPrId: 6, paraPrId: 1 })
  );

  // Bilingual greeting
  parts.push(
    buildMultilineParagraphs(ids, plan.parentNotice.greeting, {
      charPrId: 0,
      paraPrId: 0,
    })
  );
  parts.push(
    buildMultilineParagraphs(ids, translated.greeting, {
      charPrId: 6,
      paraPrId: 0,
    })
  );

  // 1. Summary table (Korean / Translated paired per row)
  parts.push(
    buildParagraph(ids, "1. 현장체험학습 운영 개요 / Overview", {
      charPrId: 3,
      paraPrId: 3,
    })
  );

  const maxSummaryLen = Math.max(
    plan.parentNotice.summaryItems.length,
    translated.summaryItems.length
  );
  const summaryRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [{ text: "구분 / Item" }, { text: "안내 내용 / Details" }],
    },
  ];
  for (let i = 0; i < maxSummaryLen; i += 1) {
    const ko = plan.parentNotice.summaryItems[i];
    const tr = translated.summaryItems[i];
    const labelText = [ko?.label, tr?.label].filter(Boolean).join("\n");
    const valText = [ko?.value, tr?.value].filter(Boolean).join("\n");
    summaryRows.push({
      cells: [
        { text: labelText, borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: valText },
      ],
    });
  }
  summaryRows.push({
    cells: [
      { text: "산출 예상경비\nEst. Cost", borderFillId: 4, charPrId: 4, paraPrId: 7 },
      {
        text: `학생 1인당 ${formatKrw(summary.perStudentCost)} (총 ${formatKrw(summary.totalBudget)} 중 학교지원 ${formatKrw(summary.schoolSupport)} 제외)`,
        borderFillId: 4,
        charPrId: 1,
      },
    ],
  });
  parts.push(buildTable(ids, [26, 74], summaryRows));

  // 2. Preparations
  parts.push(
    buildParagraph(ids, "2. 준비물 안내 / What to Bring", {
      charPrId: 3,
      paraPrId: 3,
    })
  );
  plan.parentNotice.preparationItems.forEach((koItem, idx) => {
    parts.push(buildParagraph(ids, `○ ${koItem}`, { charPrId: 0, paraPrId: 6 }));
    if (translated.preparationItems[idx]) {
      parts.push(
        buildParagraph(ids, `   - ${translated.preparationItems[idx]}`, {
          charPrId: 6,
          paraPrId: 6,
        })
      );
    }
  });

  // 3. Safety notice
  parts.push(
    buildParagraph(ids, "3. 안전 및 건강 안내 / Safety & Health", {
      charPrId: 3,
      paraPrId: 3,
    })
  );
  parts.push(
    buildMultilineParagraphs(ids, plan.parentNotice.safetyNotice, {
      charPrId: 0,
      paraPrId: 0,
    })
  );
  parts.push(
    buildMultilineParagraphs(ids, translated.safetyNotice, {
      charPrId: 6,
      paraPrId: 0,
    })
  );

  // Cut line & Bilingual Consent Form
  parts.push(
    buildParagraph(
      ids,
      "----------------------------------- 절 취 선 / Cut Here -----------------------------------",
      { charPrId: 6, paraPrId: 1 }
    )
  );
  parts.push(
    buildParagraph(
      ids,
      `${plan.meta.grade} 현장체험학습 참가 동의서`,
      { charPrId: 3, paraPrId: 1 }
    )
  );
  parts.push(
    buildParagraph(ids, translated.consentTitle, { charPrId: 6, paraPrId: 1 })
  );
  parts.push(
    buildParagraph(
      ids,
      `제출 기한: ${plan.parentNotice.consentDeadline} (${translated.consentDeadline})`,
      { charPrId: 6, paraPrId: 2 }
    )
  );

  const consentRows: TableRowSpec[] = [
    {
      cells: [
        { text: "학년·반·번호\nGrade/Class", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: `${plan.meta.grade}      반      번` },
        { text: "학생 성명\nStudent Name", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: "" },
      ],
    },
    {
      cells: [
        { text: "참가 여부\nParticipation", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text: "[  ] 참가함 (Yes, Agree)     [  ] 불참함 (No, Reason:                  )",
          colSpan: 3,
        },
      ],
    },
    {
      cells: [
        { text: "건강·알레르기\nHealth/Allergy", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text: "알레르기·멀미·복용약 기재 (Food allergies / Motion sickness / Medicine):\n ",
          colSpan: 3,
        },
      ],
    },
    {
      cells: [
        { text: "보호자 서명\nSignature", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: "성명/Name:               (서명)" },
        { text: "비상연락처\nPhone", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: "010 -          -" },
      ],
    },
  ];
  parts.push(buildTable(ids, [22, 30, 20, 28], consentRows));

  parts.push(
    buildParagraph(
      ids,
      `위 학생의 ${plan.meta.placeName} 현장체험학습 참가 및 안전 지도 사항에 동의합니다.`,
      { charPrId: 0, paraPrId: 1 }
    )
  );
  parts.push(
    buildParagraph(ids, translated.consentAgreementLine, {
      charPrId: 6,
      paraPrId: 1,
    })
  );
  parts.push(
    buildParagraph(ids, `${schoolLabel}장 귀하`, { charPrId: 1, paraPrId: 2 })
  );

  return parts;
}
