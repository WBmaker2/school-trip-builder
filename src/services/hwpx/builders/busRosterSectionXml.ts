import type { FieldTripPlan } from "../../../types/fieldTrip";
import {
  generateDefaultBusAssignments,
  summarizeBusAssignments,
} from "../../busAssignment";
import {
  buildApprovalBoxTable,
  buildParagraph,
  buildSecPrParagraph,
  buildTable,
  type TableRowSpec,
  type XmlIdGenerator,
} from "./xmlPrimitives";

/**
 * Builds "호차별 배차 및 당일 인원 점검표" OWPML section0 fragments.
 * Deliberately keeps driver name & phone blank for print-time writing (PII protection).
 */
export function buildBusRosterBodyFragments(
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
  const totals = summarizeBusAssignments(assignments);

  const title = `${plan.meta.grade} 현장체험학습(${plan.meta.placeName}) 호차별 배차·인원 점검표`;
  parts.push(buildSecPrParagraph(ids, title, 2, 1));
  parts.push(
    buildParagraph(
      ids,
      `${schoolLabel}  |  일시: ${plan.meta.tripDate} (${plan.meta.startTime}~${plan.meta.endTime})  |  총 ${assignments.length}대`,
      { charPrId: 6, paraPrId: 1 }
    )
  );

  const approvalBox = buildApprovalBoxTable(
    ids,
    plan.approvalLine ?? "4step",
    "호차별 탑승 인원 배정 및 현장 점검표"
  );
  if (approvalBox) parts.push(approvalBox);

  parts.push(buildParagraph(ids, "1. 호차별 배차 및 인원 배정 현황", { charPrId: 3, paraPrId: 3 }));
  const rosterRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [
        { text: "호차" },
        { text: "배정 학급" },
        { text: "학생 수" },
        { text: "인솔교사" },
        { text: "총 탑승" },
        { text: "인솔 역할" },
        { text: "차량번호 / 비상연락 (수기)" },
      ],
    },
    ...assignments.map((bus) => ({
      cells: [
        { text: `${bus.busNumber}호차`, paraPrId: 7, charPrId: 4 },
        { text: bus.classLabels },
        { text: `${bus.studentCount}명`, paraPrId: 9 },
        { text: `${bus.teacherCount}명`, paraPrId: 9 },
        { text: `${bus.studentCount + bus.teacherCount}명`, paraPrId: 9, charPrId: 4 },
        { text: bus.leadTeacherRole, paraPrId: 7 },
        { text: "" },
      ],
    })),
    {
      cells: [
        { text: "합계", borderFillId: 4, charPrId: 4, paraPrId: 7, colSpan: 2 },
        {
          text: `${totals.totalAssignedStudents}명`,
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 9,
        },
        {
          text: `${totals.totalAssignedTeachers}명`,
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 9,
        },
        {
          text: `${totals.totalAssignedStudents + totals.totalAssignedTeachers}명`,
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 9,
        },
        {
          text: `계획 인원: 총 ${plan.meta.studentCount + plan.meta.teacherCount}명`,
          borderFillId: 4,
          charPrId: 4,
          paraPrId: 8,
          colSpan: 2,
        },
      ],
    },
  ];
  parts.push(buildTable(ids, [9, 22, 10, 10, 10, 17, 22], rosterRows));

  parts.push(
    buildParagraph(ids, "2. 단계별 탑승 인원 확인 체크표", { charPrId: 3, paraPrId: 3 })
  );
  const checkRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [
        { text: "호차" },
        { text: "① 학교 출발 전" },
        { text: "② 현장 도착 후" },
        { text: "③ 중식·오후 집결" },
        { text: "④ 귀교 출발 전" },
        { text: "특이사항 (멀미·보건 등)" },
      ],
    },
    ...assignments.map((bus) => ({
      cells: [
        { text: `${bus.busNumber}호차`, paraPrId: 7, charPrId: 4 },
        { text: bus.checkpoints.departure ? "[✓] 완료" : "[  ] 확인", paraPrId: 7 },
        { text: bus.checkpoints.arrival ? "[✓] 완료" : "[  ] 확인", paraPrId: 7 },
        { text: bus.checkpoints.lunch ? "[✓] 완료" : "[  ] 확인", paraPrId: 7 },
        { text: bus.checkpoints.returnTrip ? "[✓] 완료" : "[  ] 확인", paraPrId: 7 },
        { text: "" },
      ],
    })),
  ];
  parts.push(buildTable(ids, [10, 16, 16, 16, 16, 26], checkRows));

  parts.push(
    buildParagraph(
      ids,
      "※ 개인정보 보호를 위해 운전자 성명·휴대전화번호 및 학생 명단은 인쇄 후 수기로 기입하고, 행사 종료 후 안전하게 파기함.",
      { charPrId: 6, paraPrId: 0 }
    )
  );

  return parts;
}
