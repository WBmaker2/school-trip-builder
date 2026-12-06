import type { FieldTripPlan } from "../../../types/fieldTrip";
import {
  buildApprovalBoxTable,
  buildParagraph,
  buildSecPrParagraph,
  buildTable,
  type TableRowSpec,
  type XmlIdGenerator,
} from "./xmlPrimitives";

const BUS_SAFETY_ITEMS = [
  "운전자 음주 여부 측정 결과 (0.00% 정상)",
  "운전자 운전면허·운수종사자 자격증명 및 본인 일치 여부",
  "전세버스 종합보험(대인·대물) 가입 및 차량 등록 유효 여부",
  "차량 내 소화기 비치(2대 이상) 및 압력 게이지 정상 여부",
  "비상 탈출용 망치(4개 이상, 형광 표시) 비치 여부",
  "전 좌석 안전띠 정상 작동 및 훼손 여부",
  "타이어 마모 상태·공기압 및 재생타이어(앞바퀴) 미사용 확인",
  "차량 전·후면 '어린이/학생 탑승 보호표지' 부착 여부",
  "비상 연락망, 구급함 및 출발 전 학생 안전교육 실시 여부",
  "차량 내 청결 상태, 냉난방기·마이크·출입문 정상 작동 여부",
];

/**
 * Builds "전세버스 출발 전 안전점검표" OWPML section0 fragments
 * with dynamic 1호차 ~ N호차 columns based on plan.meta.busCount.
 */
export function buildBusCheckBodyFragments(
  plan: FieldTripPlan,
  ids: XmlIdGenerator
): string[] {
  const parts: string[] = [];
  const schoolLabel = plan.meta.schoolName || "○○학교";
  const busCount = Math.max(1, plan.meta.busCount || 1);
  const title = `${plan.meta.grade} 현장체험학습 전세버스 출발 전 안전점검표`;

  parts.push(buildSecPrParagraph(ids, title, 2, 1));
  parts.push(
    buildParagraph(
      ids,
      `${schoolLabel}  |  운행일: ${plan.meta.tripDate}  |  목적지: ${plan.meta.placeName}  |  총 ${busCount}대`,
      { charPrId: 6, paraPrId: 1 }
    )
  );

  const approvalBox = buildApprovalBoxTable(
    ids,
    plan.approvalLine ?? "4step",
    "출발 당일 차량 안전점검 기록"
  );
  if (approvalBox) parts.push(approvalBox);

  // Split into chunks of max 4 buses per table so columns remain clean and wide on A4
  const chunkSize = 4;
  for (let startBus = 1; startBus <= busCount; startBus += chunkSize) {
    const endBus = Math.min(busCount, startBus + chunkSize - 1);
    const busNumbers: number[] = [];
    for (let b = startBus; b <= endBus; b += 1) busNumbers.push(b);

    parts.push(
      buildParagraph(
        ids,
        busCount > chunkSize
          ? `■ 차량별 안전점검표 (${startBus}호차 ~ ${endBus}호차)`
          : `■ 차량별 안전점검표 (총 ${busCount}대)`,
        { charPrId: 3, paraPrId: 3 }
      )
    );

    const busColRatio = Math.floor(42 / busNumbers.length);
    const itemColRatio = 100 - 8 - busColRatio * busNumbers.length;
    const colRatios = [8, itemColRatio, ...busNumbers.map(() => busColRatio)];

    const rows: TableRowSpec[] = [
      {
        isHeader: true,
        cells: [
          { text: "연번" },
          { text: "점검 항목 (양호: ○ / 불량: ×)" },
          ...busNumbers.map((n) => ({ text: `${n}호차` })),
        ],
      },
      {
        cells: [
          { text: "-", borderFillId: 3, charPrId: 4, paraPrId: 7 },
          { text: "차량번호 (현장 기재)", borderFillId: 3, charPrId: 4, paraPrId: 8 },
          ...busNumbers.map(() => ({ text: "", paraPrId: 7 })),
        ],
      },
      {
        cells: [
          { text: "-", borderFillId: 3, charPrId: 4, paraPrId: 7 },
          { text: "탑승 인원 (학생 / 교사)", borderFillId: 3, charPrId: 4, paraPrId: 8 },
          ...busNumbers.map((n) => {
            const assigned = plan.busAssignments?.find((a) => a.busNumber === n);
            return {
              text: assigned
                ? `${assigned.studentCount} / ${assigned.teacherCount}`
                : "   /   ",
              paraPrId: 7,
            };
          }),
        ],
      },
      ...BUS_SAFETY_ITEMS.map((item, idx) => ({
        cells: [
          { text: String(idx + 1), paraPrId: 7 },
          { text: item },
          ...busNumbers.map(() => ({ text: "[  ] ○   [  ] ×", paraPrId: 7 })),
        ],
      })),
      {
        cells: [
          { text: "확인", borderFillId: 4, charPrId: 4, paraPrId: 7 },
          { text: "호차별 인솔교사 확인 서명", borderFillId: 4, charPrId: 4, paraPrId: 8 },
          ...busNumbers.map(() => ({ text: "(서명)", borderFillId: 4, paraPrId: 7 })),
        ],
      },
    ];

    parts.push(buildTable(ids, colRatios, rows));
  }

  parts.push(
    buildParagraph(
      ids,
      "※ 이상 항목(×) 발견 시 즉시 운수업체에 시정 조치 또는 대체 차량 배차를 요청하고, 안전 확보 전까지 출발을 보류함.",
      { charPrId: 6, paraPrId: 0 }
    )
  );
  parts.push(
    buildParagraph(
      ids,
      `점검 일시: ${plan.meta.tripDate}  ${plan.meta.startTime}   /   총괄 확인자:                 (서명)`,
      { charPrId: 1, paraPrId: 2 }
    )
  );

  return parts;
}
