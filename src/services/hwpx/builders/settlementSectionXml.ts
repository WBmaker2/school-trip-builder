import type { FieldTripPlan } from "../../../types/fieldTrip";
import { calculateItemSubtotal, formatKrw } from "../../budgetCalculator";
import {
  calculateSettlementSummary,
  getItemActualAmount,
} from "../../settlementCalculator";
import {
  buildApprovalBoxTable,
  buildParagraph,
  buildSecPrParagraph,
  buildTable,
  type TableRowSpec,
  type XmlIdGenerator,
} from "./xmlPrimitives";

/**
 * Builds "현장체험학습 결과보고서 및 예산 정산서" OWPML section0 fragments.
 */
export function buildSettlementBodyFragments(
  plan: FieldTripPlan,
  ids: XmlIdGenerator
): string[] {
  const parts: string[] = [];
  const schoolLabel = plan.meta.schoolName || "○○학교";
  const settlement = calculateSettlementSummary(
    plan.budgetItems,
    plan.meta.studentCount,
    plan.meta.teacherCount,
    plan.roundUpTo100
  );

  const title = `${plan.meta.grade} 현장체험학습(${plan.meta.placeName}) 결과보고서 및 정산서`;

  parts.push(buildSecPrParagraph(ids, title, 2, 1));
  parts.push(
    buildParagraph(
      ids,
      `${schoolLabel}  |  실시일: ${plan.meta.tripDate}  |  대상: ${plan.meta.schoolLevel} ${plan.meta.grade}`,
      { charPrId: 6, paraPrId: 1 }
    )
  );

  const approvalBox = buildApprovalBoxTable(
    ids,
    plan.approvalLine ?? "4step",
    "현장체험학습 결과 및 수익자부담경비 정산 보고"
  );
  if (approvalBox) parts.push(approvalBox);

  // 1. 운영 결과 개요
  parts.push(buildParagraph(ids, "1. 현장체험학습 운영 결과", { charPrId: 3, paraPrId: 3 }));
  const resultRows: TableRowSpec[] = [
    {
      cells: [
        { text: "실시 일시", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: `${plan.meta.tripDate} (${plan.meta.startTime} ~ ${plan.meta.endTime})` },
        { text: "체험 장소", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: plan.meta.placeName },
      ],
    },
    {
      cells: [
        { text: "참가 현황", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text: `계획 ${plan.meta.studentCount}명 / 참가        명 (인솔교사 ${plan.meta.teacherCount}명)`,
        },
        { text: "안전사고 유무", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: "[  ] 무사고 완료   [  ] 특이사항 있음" },
      ],
    },
    {
      cells: [
        { text: "운영 성과 및\n개선 사항", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text: plan.document.expectedEffects.map((e) => `○ ${e}`).join("\n"),
          colSpan: 3,
        },
      ],
    },
  ];
  parts.push(buildTable(ids, [18, 32, 18, 32], resultRows));

  // 2. 예산 집행 및 정산 내역
  parts.push(
    buildParagraph(ids, "2. 소요 예산 집행 및 정산 내역", { charPrId: 3, paraPrId: 3 })
  );

  const budgetRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [
        { text: "구분" },
        { text: "항목명" },
        { text: "재원" },
        { text: "예산액(원)" },
        { text: "실집행액(원)" },
        { text: "잔액(원)" },
        { text: "정산 비고" },
      ],
    },
    ...plan.budgetItems.map((item) => {
      const planned = calculateItemSubtotal(item);
      const actual = getItemActualAmount(item);
      const balance = planned - actual;
      return {
        cells: [
          { text: item.category, paraPrId: 7 },
          { text: item.itemName },
          { text: item.isSchoolFunded ? "학교지원" : "수익자", paraPrId: 7 },
          { text: planned.toLocaleString("ko-KR"), paraPrId: 9 },
          { text: actual.toLocaleString("ko-KR"), paraPrId: 9 },
          { text: balance.toLocaleString("ko-KR"), paraPrId: 9 },
          { text: item.settlementNote || item.note },
        ],
      };
    }),
    {
      cells: [
        { text: "합계", borderFillId: 4, charPrId: 4, paraPrId: 7, colSpan: 3 },
        {
          text: settlement.plannedTotal.toLocaleString("ko-KR"),
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 9,
        },
        {
          text: settlement.actualTotal.toLocaleString("ko-KR"),
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 9,
        },
        {
          text: settlement.totalBalance.toLocaleString("ko-KR"),
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 9,
        },
        {
          text: `학교지원 집행 ${formatKrw(settlement.schoolActual)}`,
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 8,
        },
      ],
    },
  ];
  parts.push(buildTable(ids, [11, 24, 10, 13, 13, 12, 17], budgetRows));

  // 3. 수익자부담경비 정산 요약
  parts.push(
    buildParagraph(ids, "3. 수익자부담경비 1인당 정산 요약", { charPrId: 3, paraPrId: 3 })
  );
  const refundLabel =
    settlement.perStudentRefund > 0
      ? `${formatKrw(settlement.perStudentRefund)} 환불`
      : settlement.perStudentRefund < 0
        ? `${formatKrw(Math.abs(settlement.perStudentRefund))} 추가 정산 필요`
        : "0원 (잔액 없음)";

  const summaryRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [
        { text: "수익자 징수 총액" },
        { text: "수익자 실집행액" },
        { text: "수익자 정산 잔액" },
        { text: "1인당 징수액" },
        { text: "1인당 환불(정산)액" },
      ],
    },
    {
      cells: [
        { text: formatKrw(settlement.parentCollectedTotal), paraPrId: 9 },
        { text: formatKrw(settlement.parentActual), paraPrId: 9 },
        { text: formatKrw(settlement.parentBalance), paraPrId: 9, charPrId: 1 },
        { text: formatKrw(settlement.perStudentCollected), paraPrId: 9 },
        { text: refundLabel, borderFillId: 4, charPrId: 4, paraPrId: 7 },
      ],
    },
  ];
  parts.push(buildTable(ids, [20, 20, 20, 18, 22], summaryRows));

  parts.push(
    buildParagraph(
      ids,
      "○ 수익자부담경비 정산 결과는 학교 홈페이지 및 가정통신문(e알리미)을 통해 학부모에게 투명하게 공개함.",
      { charPrId: 0, paraPrId: 6 }
    )
  );
  parts.push(
    buildParagraph(ids, `${schoolLabel}장 귀하`, { charPrId: 1, paraPrId: 2 })
  );

  return parts;
}
