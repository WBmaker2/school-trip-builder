import type { FieldTripPlan } from "../../../types/fieldTrip";
import {
  calculateBudgetSummary,
  calculateItemSubtotal,
  formatKrw,
} from "../../budgetCalculator";
import {
  buildApprovalBoxTable,
  buildMultilineParagraphs,
  buildParagraph,
  buildSecPrParagraph,
  buildTable,
  type TableRowSpec,
  type XmlIdGenerator,
} from "./xmlPrimitives";

/**
 * Builds clean bullet-point text ready to paste directly into a K-에듀파인
 * (Korean school accounting ERP) 지출 품의서 body.
 */
export function buildEdufineCopyText(plan: FieldTripPlan): string {
  const summary = calculateBudgetSummary(
    plan.budgetItems,
    plan.meta.studentCount,
    plan.meta.teacherCount,
    plan.roundUpTo100
  );
  const year = plan.meta.tripDate.slice(0, 4) || String(new Date().getFullYear());
  const parentItems = plan.budgetItems.filter((i) => !i.isSchoolFunded);
  const schoolItems = plan.budgetItems.filter((i) => i.isSchoolFunded);

  const lines: string[] = [
    `[${year}학년도 ${plan.meta.grade} 현장체험학습(${plan.meta.placeName}) 소요경비 지출 품의(안)]`,
    "",
    `1. 건명: ${year}학년도 ${plan.meta.grade} 현장체험학습(${plan.meta.placeName}) 운영 경비 지출`,
    `2. 일시 및 장소: ${plan.meta.tripDate} [${plan.meta.tripDuration ?? "당일"}] (${plan.meta.startTime}~${plan.meta.endTime}) / ${plan.meta.placeName}`,
    `3. 대상 인원: 학생 ${plan.meta.studentCount}명, 인솔교사 ${plan.meta.teacherCount}명 (전세버스 ${plan.meta.busCount}대)`,
    `4. 총 소요 예산: 금 ${formatKrw(summary.totalBudget)}`,
    `   - 수익자부담경비(현장체험학습비): 금 ${formatKrw(summary.parentTotalBurden)} (학생 1인당 ${formatKrw(summary.perStudentCost)}${plan.roundUpTo100 ? ", 100원 절상" : ""})`,
    `   - 학교회계(학생복리·안전운영비): 금 ${formatKrw(summary.schoolSupport)}`,
    "",
    "5. 재원별 산출기초 내역",
    "  가. 수익자부담경비",
  ];

  if (parentItems.length > 0) {
    parentItems.forEach((item) => {
      const sub = calculateItemSubtotal(item);
      lines.push(
        `    - [${item.category}] ${item.itemName}: ${item.unitPrice.toLocaleString("ko-KR")}원 × ${item.quantity}${item.unit} = ${formatKrw(sub)}${item.note ? ` (${item.note})` : ""}`
      );
    });
  } else {
    lines.push("    - 해당 없음 (전액 학교회계 지원)");
  }

  lines.push("  나. 학교회계 지원금");
  if (schoolItems.length > 0) {
    schoolItems.forEach((item) => {
      const sub = calculateItemSubtotal(item);
      lines.push(
        `    - [${item.category}] ${item.itemName}: ${item.unitPrice.toLocaleString("ko-KR")}원 × ${item.quantity}${item.unit} = ${formatKrw(sub)}${item.note ? ` (${item.note})` : ""}`
      );
    });
  } else {
    lines.push("    - 해당 없음");
  }

  lines.push("");
  lines.push(
    "6. 집행 및 정산: 체험학습 종료 후 실집행 영수증에 따라 정산하며, 수익자부담경비 잔액 발생 시 학부모에게 환불·공개함. 끝."
  );

  return lines.join("\n");
}

/**
 * Builds "K-에듀파인 수익자부담경비 산출기초서 & 지출 품의 요약표" OWPML section0 fragments.
 */
export function buildEdufineBudgetBodyFragments(
  plan: FieldTripPlan,
  ids: XmlIdGenerator
): string[] {
  const parts: string[] = [];
  const schoolLabel = plan.meta.schoolName || "○○학교";
  const year = plan.meta.tripDate.slice(0, 4) || String(new Date().getFullYear());
  const summary = calculateBudgetSummary(
    plan.budgetItems,
    plan.meta.studentCount,
    plan.meta.teacherCount,
    plan.roundUpTo100
  );

  const parentItems = plan.budgetItems.filter((i) => !i.isSchoolFunded);
  const schoolItems = plan.budgetItems.filter((i) => i.isSchoolFunded);

  const title = `${year}학년도 ${plan.meta.grade} 현장체험학습 소요경비 산출기초서`;

  parts.push(buildSecPrParagraph(ids, title, 2, 1));
  parts.push(
    buildParagraph(
      ids,
      `${schoolLabel}  |  K-에듀파인 품의 첨부용  |  장소: ${plan.meta.placeName} (${plan.meta.tripDate})`,
      { charPrId: 6, paraPrId: 1 }
    )
  );

  const approvalBox = buildApprovalBoxTable(
    ids,
    plan.approvalLine ?? "4step",
    `품의 건명: ${year}학년도 ${plan.meta.grade} 현장체험학습 경비 지출 품의(안)`
  );
  if (approvalBox) parts.push(approvalBox);

  // 1. 재원별 세출 요약표
  parts.push(buildParagraph(ids, "1. 재원별 세출 예산 요약", { charPrId: 3, paraPrId: 3 }));
  const fundSummaryRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [
        { text: "재원 구분" },
        { text: "세출 과목(예시)" },
        { text: "항목 수" },
        { text: "소요 금액(원)" },
        { text: "산출 기준·비고" },
      ],
    },
    {
      cells: [
        { text: "수익자부담경비", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: "현장체험학습비 (수익자)" },
        { text: `${parentItems.length}건`, paraPrId: 7 },
        { text: summary.parentTotalBurden.toLocaleString("ko-KR"), paraPrId: 9, charPrId: 1 },
        {
          text: `학생 ${plan.meta.studentCount}명 / 1인당 ${formatKrw(summary.perStudentCost)}`,
        },
      ],
    },
    {
      cells: [
        { text: "학교회계 지원금", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: "학생복리·안전운영비" },
        { text: `${schoolItems.length}건`, paraPrId: 7 },
        { text: summary.schoolSupport.toLocaleString("ko-KR"), paraPrId: 9, charPrId: 1 },
        { text: `인솔교사 ${plan.meta.teacherCount}명 지원 및 안전용품` },
      ],
    },
    {
      cells: [
        { text: "총 합 계", borderFillId: 4, charPrId: 4, paraPrId: 7, colSpan: 2 },
        {
          text: `${plan.budgetItems.length}건`,
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 7,
        },
        {
          text: summary.totalBudget.toLocaleString("ko-KR"),
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 9,
        },
        {
          text: plan.roundUpTo100
            ? `100원 절상 적용 (절상 전 ${formatKrw(summary.perStudentRaw)})`
            : "원단위 실비 산출",
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 8,
        },
      ],
    },
  ];
  parts.push(buildTable(ids, [18, 22, 10, 18, 32], fundSummaryRows));

  // 2. 항목별 산출기초서 표
  parts.push(
    buildParagraph(ids, "2. 항목별 세부 산출기초 내역", { charPrId: 3, paraPrId: 3 })
  );
  const detailRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [
        { text: "구분" },
        { text: "품명(세부 내역)" },
        { text: "산출식 (단가 × 수량)" },
        { text: "금액(원)" },
        { text: "재원" },
        { text: "산출근거·비고" },
      ],
    },
    ...plan.budgetItems.map((item) => {
      const subtotal = calculateItemSubtotal(item);
      const formula = `${item.unitPrice.toLocaleString("ko-KR")}원 × ${item.quantity}${item.unit}`;
      return {
        cells: [
          { text: item.category, paraPrId: 7 },
          { text: item.itemName },
          { text: formula, paraPrId: 9 },
          { text: subtotal.toLocaleString("ko-KR"), paraPrId: 9 },
          { text: item.isSchoolFunded ? "학교회계" : "수익자부담", paraPrId: 7 },
          { text: item.note || "-" },
        ],
      };
    }),
    {
      cells: [
        { text: "소 계 (수익자부담)", borderFillId: 3, charPrId: 4, paraPrId: 7, colSpan: 3 },
        {
          text: summary.parentTotalBurden.toLocaleString("ko-KR"),
          borderFillId: 3,
          charPrId: 4,
          paraPrId: 9,
        },
        { text: "수익자부담", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text: `1인당 ${formatKrw(summary.perStudentCost)}`,
          borderFillId: 3,
          charPrId: 4,
          paraPrId: 8,
        },
      ],
    },
    {
      cells: [
        { text: "소 계 (학교회계)", borderFillId: 3, charPrId: 4, paraPrId: 7, colSpan: 3 },
        {
          text: summary.schoolSupport.toLocaleString("ko-KR"),
          borderFillId: 3,
          charPrId: 4,
          paraPrId: 9,
        },
        { text: "학교회계", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: "교사·안전 지원금", borderFillId: 3, charPrId: 4, paraPrId: 8 },
      ],
    },
    {
      cells: [
        { text: "총 계", borderFillId: 4, charPrId: 4, paraPrId: 7, colSpan: 3 },
        {
          text: summary.totalBudget.toLocaleString("ko-KR"),
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 9,
        },
        { text: "전체 재원", borderFillId: 4, charPrId: 4, paraPrId: 7 },
        {
          text: `학생 ${plan.meta.studentCount}명 · 교사 ${plan.meta.teacherCount}명`,
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 8,
        },
      ],
    },
  ];
  parts.push(buildTable(ids, [11, 24, 21, 13, 12, 19], detailRows));

  // 3. 집행 및 정산 유의사항
  parts.push(
    buildParagraph(ids, "3. 예산 집행 및 정산 기준", { charPrId: 3, paraPrId: 3 })
  );
  parts.push(
    buildMultilineParagraphs(
      ids,
      "가. 전세버스 임차, 단체식당, 숙박 등 추정가격 기준에 따라 학교장터(S2B)·나라장터(G2B) 또는 2인 이상 견적 제출을 통해 투명하게 계약함.\n나. 저소득층·교육급여·다자녀 지원 대상 학생은 별도 징수하지 않고 학교회계(교육청 지원금)에서 대체 집행함.\n다. 체험학습 종료 후 실집행 영수증을 근거로 정산서를 작성하고, 수익자부담경비 잔액은 학부모에게 환불·공개함.",
      { charPrId: 0, paraPrId: 6 }
    )
  );
  parts.push(
    buildParagraph(ids, `${schoolLabel} 행정실·출납원 협조`, {
      charPrId: 6,
      paraPrId: 2,
    })
  );

  return parts;
}
