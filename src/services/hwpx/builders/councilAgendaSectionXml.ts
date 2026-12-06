import type { FieldTripPlan } from "../../../types/fieldTrip";
import {
  calculateBudgetSummary,
  calculateItemSubtotal,
  formatKrw,
} from "../../budgetCalculator";
import {
  buildMultilineParagraphs,
  buildParagraph,
  buildSecPrParagraph,
  buildTable,
  type TableRowSpec,
  type XmlIdGenerator,
} from "./xmlPrimitives";

/**
 * Builds "학교운영위원회 심의(자문) 안건서" OWPML section0 fragments.
 * Follows Korean public/private school council agenda structure:
 * 의안 헤더표 -> 1. 제안 이유 -> 2. 주요 운영 내용 -> 3. 소요 예산 및 수익자부담경비 ->
 * 4. 저소득층·교육급여·다자녀 학생 경비 지원 계획 -> 5. 학생 안전관리 및 보험 가입 대책.
 */
export function buildCouncilAgendaBodyFragments(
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

  const waypointsText =
    plan.meta.waypoints && plan.meta.waypoints.length > 0
      ? `${plan.meta.placeName} 외 ${plan.meta.waypoints
          .map((w) => w.placeName)
          .filter(Boolean)
          .join(", ")}`
      : plan.meta.placeName;

  const title = `${year}학년도 ${plan.meta.grade} 현장체험학습 실시 및 수익자부담경비 징수(안)`;

  parts.push(buildSecPrParagraph(ids, "학교운영위원회 심의 안건", 2, 1));
  parts.push(
    buildParagraph(ids, title, {
      charPrId: 1,
      paraPrId: 1,
    })
  );

  // 의안 헤더표 (의안번호 / 제출연월일 / 제출자 / 심의 구분)
  const headerRows: TableRowSpec[] = [
    {
      cells: [
        { text: "의 안 번 호", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: `제 ${year} -      호`, paraPrId: 7 },
        { text: "제출연월일", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: `${year}.    .    .`, paraPrId: 7 },
      ],
    },
    {
      cells: [
        { text: "제 출 자", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: `${schoolLabel}장`, paraPrId: 7 },
        { text: "심 의 구 분", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: "심의(자문) 안건", paraPrId: 7 },
      ],
    },
    {
      cells: [
        { text: "안 건 명", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: title, colSpan: 3, charPrId: 1, paraPrId: 8 },
      ],
    },
  ];
  parts.push(buildTable(ids, [18, 32, 18, 32], headerRows, { repeatHeader: false }));

  // 1. 제안 이유
  parts.push(buildParagraph(ids, "1. 제안 이유", { charPrId: 3, paraPrId: 3 }));
  parts.push(
    buildMultilineParagraphs(
      ids,
      `가. ${plan.document.purpose}\n나. 초·중등교육법 제32조 및 시·도교육청 현장체험학습 운영 매뉴얼에 따라 ${plan.meta.grade} 현장체험학습 실시 계획과 수익자부담경비 징수 내역에 대하여 학교운영위원회의 심의(자문)를 받고자 함.`,
      { charPrId: 0, paraPrId: 6 }
    )
  );

  // 2. 주요 운영 내용
  parts.push(buildParagraph(ids, "2. 주요 운영 내용", { charPrId: 3, paraPrId: 3 }));
  const overviewRows: TableRowSpec[] = [
    {
      cells: [
        { text: "운영 일시", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text: `${plan.meta.tripDate} [${plan.meta.tripDuration ?? "당일"}] (${plan.meta.startTime} ~ ${plan.meta.endTime})`,
        },
        { text: "체험 장소", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: waypointsText },
      ],
    },
    {
      cells: [
        { text: "참가 대상", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text: `${plan.meta.schoolLevel} ${plan.meta.grade} 학생 ${plan.meta.studentCount}명, 인솔교사 ${plan.meta.teacherCount}명`,
        },
        { text: "교통·배차", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: `45인승 전세버스 ${plan.meta.busCount}대 (차량당 40명 이하 기준)` },
      ],
    },
    {
      cells: [
        { text: "식사 방식", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text:
            plan.safety.nearbyRestaurants[0]
              ? `${plan.safety.nearbyRestaurants[0].name} 등 (알레르기 대체식 확인)`
              : "가정 도시락 또는 지정 단체식당 운영",
        },
        { text: "우천·비상 대책", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text: plan.venueSummary.indoorAvailableOnRain
            ? "실내 전시·체험 구역 우선 운영"
            : "우천·기상특보 시 실내 대체 활동 전환",
        },
      ],
    },
    {
      cells: [
        { text: "미참가 학생\n지도 방안", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text: "현장체험학습 미참가(미희망) 학생은 학교 등교 후 별도 교실에서 담당 교사 지도하에 대체 교육과정(독서·주제탐구 등)을 운영하여 학습권을 보장함.",
          colSpan: 3,
        },
      ],
    },
  ];
  parts.push(buildTable(ids, [18, 32, 18, 32], overviewRows));

  // 3. 소요 예산 및 수익자부담경비 산출 내역
  parts.push(
    buildParagraph(ids, "3. 소요 예산 및 수익자부담경비 산출 내역", {
      charPrId: 3,
      paraPrId: 3,
    })
  );

  const summaryRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [
        { text: "총 소요 예산" },
        { text: "학교회계 지원금" },
        { text: "수익자 부담 총액" },
        { text: "학생 1인당 징수 예정액" },
      ],
    },
    {
      cells: [
        { text: formatKrw(summary.totalBudget), paraPrId: 9, charPrId: 1 },
        { text: formatKrw(summary.schoolSupport), paraPrId: 9 },
        { text: formatKrw(summary.parentTotalBurden), paraPrId: 9 },
        {
          text: `${formatKrw(summary.perStudentCost)} (${plan.roundUpTo100 ? "100원 절상" : "원단위"})`,
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 7,
        },
      ],
    },
  ];
  parts.push(buildTable(ids, [24, 24, 24, 28], summaryRows));

  const budgetRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [
        { text: "구분" },
        { text: "산출 내역" },
        { text: "단가(원)" },
        { text: "수량" },
        { text: "금액(원)" },
        { text: "재원 구분" },
      ],
    },
    ...plan.budgetItems.map((item) => ({
      cells: [
        { text: item.category, paraPrId: 7 },
        { text: item.itemName },
        { text: item.unitPrice.toLocaleString("ko-KR"), paraPrId: 9 },
        { text: `${item.quantity}${item.unit}`, paraPrId: 7 },
        { text: calculateItemSubtotal(item).toLocaleString("ko-KR"), paraPrId: 9 },
        { text: item.isSchoolFunded ? "학교지원" : "수익자부담", paraPrId: 7 },
      ],
    })),
    {
      cells: [
        { text: "합 계", borderFillId: 4, charPrId: 4, paraPrId: 7, colSpan: 4 },
        {
          text: summary.totalBudget.toLocaleString("ko-KR"),
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 9,
        },
        {
          text: `1인당 ${formatKrw(summary.perStudentCost)}`,
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 7,
        },
      ],
    },
  ];
  parts.push(buildTable(ids, [13, 33, 14, 10, 15, 15], budgetRows));

  // 4. 저소득층·교육급여·다자녀 학생 경비 지원 계획
  parts.push(
    buildParagraph(ids, "4. 저소득층·교육급여·다자녀 학생 경비 지원 계획", {
      charPrId: 3,
      paraPrId: 3,
    })
  );
  parts.push(
    buildMultilineParagraphs(
      ids,
      "가. 기초생활수급자, 차상위계층, 한부모가족, 법정 교육비 지원 대상자 및 학교장 추천 학생에 대하여 교육청 현장체험학습비 지원 예산 및 학교회계에서 수익자부담경비를 우선 지원함.\n나. 지원 대상 학생의 명단과 지원 여부는 철저히 비공개 처리하여 낙인감이 발생하지 않도록 보호하며, 사후 정산 잔액 발생 시 수익자부담경비 정산 기준에 따라 투명하게 환불·공개함.",
      { charPrId: 0, paraPrId: 6 }
    )
  );

  // 5. 학생 안전관리 및 보험 가입 대책
  parts.push(
    buildParagraph(ids, "5. 학생 안전관리 및 보험 가입 대책", {
      charPrId: 3,
      paraPrId: 3,
    })
  );
  const nearestHospital = plan.safety.emergencyHospitals[0]
    ? `${plan.safety.emergencyHospitals[0].name} (${plan.safety.emergencyHospitals[0].distanceOrNote || plan.safety.emergencyHospitals[0].detail})`
    : "인근 종합병원 응급실 사전 연계";
  const safetyBullets = [
    `가. 사전답사 및 계약 검증: 체험장소(${plan.safety.venueAddress}) 안전시설, 대형버스 승하차 구역, 식사 공간 및 화장실 위생을 사전 점검 완료.`,
    `나. 차량·운전자 안전관리: 출발 전 전세버스 운전자 음주측정, 자격·보험·안전띠·소화기·비상망치 점검표 작성 의무화.`,
    `다. 응급의료 및 보험: 최단거리 응급의료기관(${nearestHospital}) 비상 이송 동선 확보 및 참가 학생·교사 전원 국내 여행자보험(상해·배상책임) 가입.`,
    `라. 사전 안전교육: 출발 전 학급별 안전교육 슬라이드 및 학생용 미아방지 안전카드를 배부하여 집결·대피 수칙 숙지.`,
  ];
  parts.push(buildMultilineParagraphs(ids, safetyBullets.join("\n"), { charPrId: 0, paraPrId: 6 }));

  parts.push(
    buildParagraph(ids, `${schoolLabel}운영위원회 위원장 귀하`, {
      charPrId: 1,
      paraPrId: 2,
    })
  );

  return parts;
}
