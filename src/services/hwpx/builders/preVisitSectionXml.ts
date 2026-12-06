import type { FieldTripPlan } from "../../../types/fieldTrip";
import {
  buildApprovalBoxTable,
  buildParagraph,
  buildSecPrParagraph,
  buildTable,
  type TableRowSpec,
  type XmlIdGenerator,
} from "./xmlPrimitives";

/**
 * Builds "현장체험학습 사전답사 보고서" OWPML section0 fragments.
 */
export function buildPreVisitBodyFragments(
  plan: FieldTripPlan,
  ids: XmlIdGenerator
): string[] {
  const parts: string[] = [];
  const schoolLabel = plan.meta.schoolName || "○○학교";
  const title = `${plan.meta.grade} 현장체험학습(${plan.meta.placeName}) 사전답사 보고서`;

  parts.push(buildSecPrParagraph(ids, title, 2, 1));
  parts.push(
    buildParagraph(ids, `${schoolLabel}  |  체험 예정일: ${plan.meta.tripDate}`, {
      charPrId: 6,
      paraPrId: 1,
    })
  );

  const approvalBox = buildApprovalBoxTable(
    ids,
    plan.approvalLine ?? "4step",
    "현장체험학습 사전답사 결과 보고"
  );
  if (approvalBox) parts.push(approvalBox);

  // 1. 답사 개요
  parts.push(buildParagraph(ids, "1. 사전답사 개요", { charPrId: 3, paraPrId: 3 }));
  const overviewRows: TableRowSpec[] = [
    {
      cells: [
        { text: "답사 일시", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: "202   년     월     일 (     요일)" },
        { text: "답사 장소", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: plan.meta.placeName },
      ],
    },
    {
      cells: [
        { text: "소재지 주소", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: plan.safety.venueAddress, colSpan: 3 },
      ],
    },
    {
      cells: [
        { text: "답사자(직/성명)", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: "교사               외     명" },
        { text: "예정 참가인원", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text: `학생 ${plan.meta.studentCount}명, 교사 ${plan.meta.teacherCount}명 (버스 ${plan.meta.busCount}대)`,
        },
      ],
    },
  ];
  parts.push(buildTable(ids, [18, 32, 18, 32], overviewRows));

  // 2. 현장 안전·시설 점검 결과
  parts.push(
    buildParagraph(ids, "2. 현장 안전 및 시설 점검 결과", { charPrId: 3, paraPrId: 3 })
  );

  const parkingSummary =
    plan.safety.busParking.map((b) => `${b.name}: ${b.detail}`).join("\n") ||
    "대형버스 주차 및 승하차 구역 현장 확인";
  const mealSummary =
    plan.safety.nearbyRestaurants.map((r) => `${r.name}: ${r.detail}`).join("\n") ||
    "단체 식사 및 도시락 구역 확인";
  const hospitalSummary =
    plan.safety.emergencyHospitals
      .map((h) => `${h.name} (${h.distanceOrNote || h.detail})`)
      .join("\n") || "최단거리 응급의료기관 확인";

  const inspectRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [
        { text: "점검 영역" },
        { text: "사전 조사 및 현장 확인 사항" },
        { text: "점검 결과" },
      ],
    },
    {
      cells: [
        { text: "대형버스 주차\n및 승하차 안전", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: parkingSummary },
        { text: "[  ] 적합\n[  ] 보완", paraPrId: 7 },
      ],
    },
    {
      cells: [
        { text: "단체 식사 공간\n및 위생 상태", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: mealSummary },
        { text: "[  ] 적합\n[  ] 보완", paraPrId: 7 },
      ],
    },
    {
      cells: [
        { text: "화장실·편의\n및 이동약자 동선", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: plan.safety.restroomsAndAccessibility },
        { text: "[  ] 적합\n[  ] 보완", paraPrId: 7 },
      ],
    },
    {
      cells: [
        { text: "최단거리 응급실\n및 비상 연락망", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: hospitalSummary },
        { text: "[  ] 적합\n[  ] 보완", paraPrId: 7 },
      ],
    },
    {
      cells: [
        { text: "운영시간·휴무일\n및 단체 예약", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text: `운영: ${plan.venueSummary.operatingHours}\n휴무: ${plan.venueSummary.closedDays}\n예약: ${plan.venueSummary.reservationMethod}`,
        },
        { text: "[  ] 적합\n[  ] 보완", paraPrId: 7 },
      ],
    },
    {
      cells: [
        { text: "우천·미세먼지\n대체 동선", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: plan.safety.rainyDayPlan },
        { text: "[  ] 적합\n[  ] 보완", paraPrId: 7 },
      ],
    },
  ];
  parts.push(buildTable(ids, [20, 64, 16], inspectRows));

  // 3. 위험 요소 및 보완 대책
  parts.push(
    buildParagraph(ids, "3. 현장 위험 요소 및 보완 대책", { charPrId: 3, paraPrId: 3 })
  );
  const hazardRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [{ text: "예상 위험 요소" }, { text: "현장 안전 보완 대책" }],
    },
    {
      rowHeight: 2400,
      cells: [
        { text: "차량 승하차 및 주차장 이동 구간 차량 교행" },
        { text: "안전선 내 2열 이동, 선두·후미 인솔교사 배치 및 차량 통제 확인" },
      ],
    },
    {
      rowHeight: 2400,
      cells: [
        { text: "추가 확인 위험 요소 (답사 시 기재):" },
        { text: "보완 조치 사항 (답사 시 기재):" },
      ],
    },
  ];
  parts.push(buildTable(ids, [42, 58], hazardRows));

  // 4. 현장 답사 사진 첨부란
  parts.push(
    buildParagraph(ids, "4. 사전답사 현장 사진 (주차장·관람동선·식사장소·화장실)", {
      charPrId: 3,
      paraPrId: 3,
    })
  );
  const photoRows: TableRowSpec[] = [
    {
      rowHeight: 5400,
      cells: [
        { text: "[사진 1] 대형버스 주차 및 승하차 구역", paraPrId: 7, charPrId: 6 },
        { text: "[사진 2] 주요 체험·관람 동선 및 집결지", paraPrId: 7, charPrId: 6 },
      ],
    },
    {
      rowHeight: 5400,
      cells: [
        { text: "[사진 3] 단체 식사(도시락) 공간 및 화장실", paraPrId: 7, charPrId: 6 },
        { text: "[사진 4] 우천 대피 공간 / 안내데스크·의무실", paraPrId: 7, charPrId: 6 },
      ],
    },
  ];
  parts.push(buildTable(ids, [50, 50], photoRows, { repeatHeader: false }));

  // 5. 종합 의견
  parts.push(buildParagraph(ids, "5. 종합 답사 의견", { charPrId: 3, paraPrId: 3 }));
  parts.push(
    buildParagraph(
      ids,
      "○ 상기 장소는 학생 안전 동선, 주차, 편의시설 및 교육과정 연계성을 사전 확인한 결과 현장체험학습 실시에 [  ] 적합함  /  [  ] 보완 후 적합함으로 판단됨.",
      { charPrId: 0, paraPrId: 6 }
    )
  );
  parts.push(
    buildParagraph(ids, `${schoolLabel}장 귀하`, { charPrId: 1, paraPrId: 2 })
  );

  return parts;
}
