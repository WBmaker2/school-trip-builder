import { getTripDays, type FieldTripPlan } from "../../../types/fieldTrip";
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

const KOREAN_GA_NA = ["가", "나", "다", "라", "마", "바", "사", "아", "자", "차"];

export function buildPlanBodyFragments(
  plan: FieldTripPlan,
  ids: XmlIdGenerator,
  includeSecPr: boolean
): string[] {
  const parts: string[] = [];
  const schoolLabel = plan.meta.schoolName || "○○학교";
  const tripDays = plan.meta.tripDays ?? getTripDays(plan.meta.tripDuration);
  const durationLabel = plan.meta.tripDuration ?? "당일";
  const waypoints = plan.meta.waypoints ?? [];
  const placeDisplay =
    waypoints.length > 0
      ? `${plan.meta.placeName} 외 ${waypoints.length}곳 (${waypoints.map((w) => w.placeName).join(", ")})`
      : plan.meta.placeName;

  const summary = calculateBudgetSummary(
    plan.budgetItems,
    plan.meta.studentCount,
    plan.meta.teacherCount,
    plan.roundUpTo100
  );

  // Title
  if (includeSecPr) {
    parts.push(buildSecPrParagraph(ids, plan.document.title, 2, 1));
  } else {
    parts.push(buildParagraph(ids, plan.document.title, { charPrId: 2, paraPrId: 1 }));
  }

  parts.push(
    buildParagraph(
      ids,
      `${schoolLabel}  |  대상: ${plan.meta.schoolLevel} ${plan.meta.grade} (학생 ${plan.meta.studentCount}명, 인솔교사 ${plan.meta.teacherCount}명)`,
      { charPrId: 6, paraPrId: 1 }
    )
  );

  // Official Approval Box (결재란)
  const approvalBox = buildApprovalBoxTable(
    ids,
    plan.approvalLine ?? "4step",
    `${schoolLabel} 내부결재 기안 붙임`
  );
  if (approvalBox) {
    parts.push(approvalBox);
  }

  // Overview summary table
  const overviewRows: TableRowSpec[] = [
    {
      isHeader: false,
      cells: [
        { text: "체험 일시", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text: `${plan.meta.tripDate} [${durationLabel}] (${plan.meta.startTime} ~ ${plan.meta.endTime})`,
        },
        { text: "체험 장소", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: placeDisplay },
      ],
    },
    {
      isHeader: false,
      cells: [
        { text: "참가 인원", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text: `총 ${plan.meta.studentCount + plan.meta.teacherCount}명 (학생 ${plan.meta.studentCount}명, 교사 ${plan.meta.teacherCount}명)`,
        },
        { text: "이동 수단", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: `전세버스 ${plan.meta.busCount}대 (출발: ${plan.meta.departureRegion})` },
      ],
    },
    {
      isHeader: false,
      cells: [
        { text: "운영·휴무", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: `${plan.venueSummary.operatingHours} / 휴무: ${plan.venueSummary.closedDays}` },
        { text: "1인당 예상경비", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        {
          text: `${formatKrw(summary.perStudentCost)} (총 예산 ${formatKrw(summary.totalBudget)})`,
          charPrId: 1,
        },
      ],
    },
  ];
  parts.push(buildTable(ids, [16, 34, 16, 34], overviewRows));

  // 1. 목적
  parts.push(buildParagraph(ids, "1. 목적", { charPrId: 3, paraPrId: 3 }));
  parts.push(
    buildMultilineParagraphs(ids, `가. ${plan.document.purpose}`, {
      charPrId: 0,
      paraPrId: 4,
    })
  );

  // 2. 방침
  parts.push(buildParagraph(ids, "2. 운영 방침", { charPrId: 3, paraPrId: 3 }));
  plan.document.policies.forEach((policy, idx) => {
    const bullet = KOREAN_GA_NA[idx] ? `${KOREAN_GA_NA[idx]}.` : `${idx + 1})`;
    parts.push(
      buildMultilineParagraphs(ids, `${bullet} ${policy}`, {
        charPrId: 0,
        paraPrId: 4,
      })
    );
  });

  // 3. 세부 추진 일정
  parts.push(buildParagraph(ids, "3. 세부 추진 일정", { charPrId: 3, paraPrId: 3 }));
  if (tripDays > 1) {
    const scheduleRows: TableRowSpec[] = [
      {
        isHeader: true,
        cells: [
          { text: "일차" },
          { text: "시간" },
          { text: "주요 활동 내용" },
          { text: "장소" },
          { text: "담당" },
          { text: "안전 유의사항" },
        ],
      },
      ...plan.schedule.map((row) => ({
        cells: [
          { text: `${row.day ?? 1}일차`, paraPrId: 7, charPrId: 4 },
          { text: row.timeRange, paraPrId: 7 },
          { text: row.activity },
          { text: row.location, paraPrId: 7 },
          { text: row.leadRole, paraPrId: 7 },
          { text: row.safetyNote },
        ],
      })),
    ];
    parts.push(buildTable(ids, [8, 14, 26, 16, 12, 24], scheduleRows));
  } else {
    const scheduleRows: TableRowSpec[] = [
      {
        isHeader: true,
        cells: [
          { text: "시간" },
          { text: "주요 활동 내용" },
          { text: "장소" },
          { text: "담당" },
          { text: "안전 유의사항" },
        ],
      },
      ...plan.schedule.map((row) => ({
        cells: [
          { text: row.timeRange, paraPrId: 7 },
          { text: row.activity },
          { text: row.location, paraPrId: 7 },
          { text: row.leadRole, paraPrId: 7 },
          { text: row.safetyNote },
        ],
      })),
    ];
    parts.push(buildTable(ids, [15, 28, 17, 13, 27], scheduleRows));
  }

  // 4. 인솔교사 역할 분담
  parts.push(buildParagraph(ids, "4. 인솔교사 역할 분담", { charPrId: 3, paraPrId: 3 }));
  const roleRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [{ text: "역할 구분" }, { text: "배치 인원" }, { text: "주요 임무 및 안전 책임" }],
    },
    ...plan.staffRoles.map((role) => ({
      cells: [
        { text: role.roleName, paraPrId: 7, charPrId: 4 },
        { text: `${role.assignedCount}명`, paraPrId: 7 },
        { text: role.responsibilities.map((r) => `○ ${r}`).join("\n") },
      ],
    })),
  ];
  parts.push(buildTable(ids, [22, 13, 65], roleRows));

  // 5. 안전 및 응급 대응 매뉴얼
  parts.push(buildParagraph(ids, "5. 현장 안전 및 응급 대응 매뉴얼", { charPrId: 3, paraPrId: 3 }));
  parts.push(
    buildParagraph(ids, `가. 체험장소 주소: ${plan.safety.venueAddress}`, {
      charPrId: 0,
      paraPrId: 4,
    })
  );
  parts.push(
    buildParagraph(ids, "나. 대형버스 주차·단체 식사·인근 응급의료기관 현황", {
      charPrId: 0,
      paraPrId: 4,
    })
  );

  const safetyRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [{ text: "구분" }, { text: "시설·기관명" }, { text: "세부 안내 및 거리" }],
    },
    ...plan.safety.busParking.map((pt) => ({
      cells: [
        { text: "대형버스 주차·승하차", paraPrId: 7, charPrId: 4 },
        { text: pt.name },
        { text: `${pt.detail}${pt.distanceOrNote ? ` (${pt.distanceOrNote})` : ""}` },
      ],
    })),
    ...plan.safety.nearbyRestaurants.map((pt) => ({
      cells: [
        { text: "단체 식사 공간", paraPrId: 7, charPrId: 4 },
        { text: pt.name },
        { text: `${pt.detail}${pt.distanceOrNote ? ` (${pt.distanceOrNote})` : ""}` },
      ],
    })),
    ...plan.safety.emergencyHospitals.map((pt) => ({
      cells: [
        { text: "인근 응급의료기관", paraPrId: 7, charPrId: 4 },
        { text: pt.name },
        { text: `${pt.detail}${pt.distanceOrNote ? ` (${pt.distanceOrNote})` : ""}` },
      ],
    })),
  ];
  parts.push(buildTable(ids, [20, 28, 52], safetyRows));

  parts.push(
    buildMultilineParagraphs(ids, `다. 화장실 및 편의시설: ${plan.safety.restroomsAndAccessibility}`, {
      charPrId: 0,
      paraPrId: 4,
    })
  );
  parts.push(
    buildMultilineParagraphs(ids, `라. 우천 및 미세먼지 대책: ${plan.safety.rainyDayPlan}`, {
      charPrId: 0,
      paraPrId: 4,
    })
  );

  if (plan.safety.overnightSafety) {
    parts.push(
      buildParagraph(ids, "마. 숙박형 야간 생활지도 및 화재 대피 매뉴얼", {
        charPrId: 0,
        paraPrId: 4,
      })
    );
    parts.push(
      buildParagraph(
        ids,
        `1) 숙소 및 취침·점호 시각: ${plan.safety.overnightSafety.accommodationName || "지정 숙소"} (${plan.safety.overnightSafety.curfewTime})`,
        { charPrId: 0, paraPrId: 5 }
      )
    );
    parts.push(
      buildMultilineParagraphs(
        ids,
        `2) 야간 순찰 계획: ${plan.safety.overnightSafety.nightPatrolPlan}`,
        { charPrId: 0, paraPrId: 5 }
      )
    );
    parts.push(
      buildMultilineParagraphs(
        ids,
        `3) 화재·비상 대피 요령: ${plan.safety.overnightSafety.fireEvacuationNote}`,
        { charPrId: 0, paraPrId: 5 }
      )
    );
  }

  const checklistLabel = plan.safety.overnightSafety ? "바." : "마.";
  parts.push(
    buildParagraph(ids, `${checklistLabel} 사전 안전점검 체크리스트`, {
      charPrId: 0,
      paraPrId: 4,
    })
  );
  plan.safety.preTripChecklist.forEach((item, idx) => {
    parts.push(
      buildMultilineParagraphs(ids, `${idx + 1}) [  ] ${item}`, {
        charPrId: 0,
        paraPrId: 5,
      })
    );
  });

  // 6. 소요 예산 산출 내역
  parts.push(buildParagraph(ids, "6. 소요 예산 산출 내역", { charPrId: 3, paraPrId: 3 }));
  const budgetRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [
        { text: "구분" },
        { text: "항목명" },
        { text: "단가(원)" },
        { text: "수량" },
        { text: "소계(원)" },
        { text: "재원" },
        { text: "비고" },
      ],
    },
    ...plan.budgetItems.map((item) => ({
      cells: [
        { text: item.category, paraPrId: 7 },
        { text: item.itemName },
        { text: Math.round(item.unitPrice).toLocaleString("ko-KR"), paraPrId: 9 },
        { text: `${item.quantity}${item.unit}`, paraPrId: 7 },
        { text: calculateItemSubtotal(item).toLocaleString("ko-KR"), paraPrId: 9 },
        { text: item.isSchoolFunded ? "학교지원" : "수익자", paraPrId: 7 },
        { text: item.note },
      ],
    })),
    {
      cells: [
        { text: "합계", borderFillId: 4, charPrId: 4, paraPrId: 7, colSpan: 4 },
        {
          text: `${summary.totalBudget.toLocaleString("ko-KR")}원`,
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 9,
        },
        {
          text: `학교지원 ${formatKrw(summary.schoolSupport)} / 수익자 1인 ${formatKrw(summary.perStudentCost)}`,
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 8,
          colSpan: 2,
        },
      ],
    },
  ];
  parts.push(buildTable(ids, [11, 24, 12, 9, 13, 10, 21], budgetRows));

  // 7. 기대 효과
  parts.push(buildParagraph(ids, "7. 기대 효과", { charPrId: 3, paraPrId: 3 }));
  plan.document.expectedEffects.forEach((effect) => {
    parts.push(
      buildMultilineParagraphs(ids, `○ ${effect}`, { charPrId: 0, paraPrId: 6 })
    );
  });

  // 참고 출처
  if (plan.citations.maps.length > 0 || plan.citations.search.length > 0) {
    parts.push(buildParagraph(ids, "8. 조사 참고 출처", { charPrId: 3, paraPrId: 3 }));
    if (plan.citations.maps.length > 0) {
      parts.push(
        buildParagraph(ids, "가. 공간·주차·응급실 정보 출처: Google Maps", {
          charPrId: 6,
          paraPrId: 4,
        })
      );
      plan.citations.maps.forEach((c) => {
        parts.push(
          buildParagraph(ids, `○ ${c.name} (${c.url})`, { charPrId: 6, paraPrId: 6 })
        );
      });
    }
    if (plan.citations.search.length > 0) {
      parts.push(
        buildParagraph(ids, "나. 입장료·운영·예약 정보 출처 (Google Search)", {
          charPrId: 6,
          paraPrId: 4,
        })
      );
      plan.citations.search.forEach((c) => {
        parts.push(
          buildParagraph(ids, `○ ${c.title} (${c.url})`, { charPrId: 6, paraPrId: 6 })
        );
      });
    }
  }

  return parts;
}
