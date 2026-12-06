import type { FieldTripPlan } from "../../../types/fieldTrip";
import { generateDefaultBusAssignments } from "../../busAssignment";
import {
  buildParagraph,
  buildSecPrParagraph,
  buildTable,
  type TableRowSpec,
  type XmlIdGenerator,
} from "./xmlPrimitives";

/**
 * Builds an A4 8-cut (2 columns x 4 rows) Student Lost-Child Prevention & Rally Safety Card (.hwpx).
 * Deliberately leaves student name and teacher phone blank for manual pen entry (PII protection).
 */
export function buildSafetyCardBodyFragments(
  plan: FieldTripPlan,
  ids: XmlIdGenerator
): string[] {
  const parts: string[] = [];
  const schoolLabel = plan.meta.schoolName || "○○학교";
  const assignments =
    plan.busAssignments && plan.busAssignments.length > 0
      ? plan.busAssignments
      : generateDefaultBusAssignments(
          plan.meta.studentCount,
          plan.meta.teacherCount,
          plan.meta.busCount,
          plan.meta.grade
        );

  const hospitalName =
    plan.safety.emergencyHospitals[0]?.name || "인근 종합병원 응급실";

  parts.push(
    buildSecPrParagraph(
      ids,
      `${schoolLabel} ${plan.meta.grade} 현장체험학습 학생 안전카드 (A4 8분할 절취용)`,
      3,
      1,
      false
    )
  );
  parts.push(
    buildParagraph(
      ids,
      "※ 점선/테두리를 따라 오려 명찰 케이스나 배낭 고리에 부착해 사용하세요. (비상연락처는 인쇄 후 수기 기입)",
      { charPrId: 6, paraPrId: 1 }
    )
  );

  const cardTexts: string[] = Array.from({ length: 8 }, (_, idx) => {
    const bus = assignments[idx % assignments.length];
    const busLabel = bus ? `${bus.busNumber}호차` : "___호차";
    return [
      `[${schoolLabel} 현장체험학습 안전카드]`,
      `장소: ${plan.meta.placeName} (${plan.meta.tripDate})`,
      `소속: ${plan.meta.grade} ____반 ____번  이름: __________`,
      `차량: ${busLabel}  |  귀교 집합: ${plan.meta.endTime} 전 안내 장소`,
      `----------------------------------`,
      `★ 길을 잃었을 때 3단계 약속`,
      `1) 당황하지 말고 그 자리에 멈춰 서기`,
      `2) 가까운 안내데스크·직원에게 도움 요청`,
      `3) 아래 비상연락처로 선생님께 전화 부탁`,
      `비상연락(수기): 010-____-____  /  긴급 119`,
      `인근 응급실: ${hospitalName}`,
    ].join("\n");
  });

  const rows: TableRowSpec[] = [];
  for (let r = 0; r < 4; r += 1) {
    // 4 rows * 14800 = 59200 HWPUNIT, safely fitting all 8 cards on a single A4 sheet
    rows.push({
      rowHeight: 14800,
      cells: [
        { text: cardTexts[r * 2], borderFillId: 2, charPrId: 5, paraPrId: 8 },
        { text: cardTexts[r * 2 + 1], borderFillId: 2, charPrId: 5, paraPrId: 8 },
      ],
    });
  }

  parts.push(buildTable(ids, [50, 50], rows, { repeatHeader: false }));

  return parts;
}
