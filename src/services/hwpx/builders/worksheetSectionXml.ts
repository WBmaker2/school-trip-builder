import type { FieldTripPlan } from "../../../types/fieldTrip";
import {
  buildParagraph,
  buildSecPrParagraph,
  buildTable,
  type TableRowSpec,
  type XmlIdGenerator,
} from "./xmlPrimitives";

/**
 * Builds "학생용 현장체험학습 탐구 활동지" OWPML section0 fragments,
 * automatically tailored to elementary vs middle/high school level.
 */
export function buildWorksheetBodyFragments(
  plan: FieldTripPlan,
  ids: XmlIdGenerator
): string[] {
  const parts: string[] = [];
  const schoolLabel = plan.meta.schoolName || "○○학교";
  const isElementary = plan.meta.schoolLevel === "초등학교";
  const waypoints = plan.meta.waypoints ?? [];
  const courseText =
    waypoints.length > 0
      ? `${plan.meta.placeName} → ${waypoints.map((w) => w.placeName).join(" → ")}`
      : plan.meta.placeName;

  const title = isElementary
    ? `${plan.meta.placeName} 현장체험학습 탐구 활동지`
    : `${plan.meta.grade} 현장체험학습(${plan.meta.placeName}) 주제 탐구 보고서`;

  parts.push(buildSecPrParagraph(ids, title, 2, 1));
  parts.push(
    buildParagraph(
      ids,
      `${schoolLabel}  |  일시: ${plan.meta.tripDate}  |  탐방 코스: ${courseText}`,
      { charPrId: 6, paraPrId: 1 }
    )
  );

  // Student info header table
  const studentInfoRows: TableRowSpec[] = [
    {
      cells: [
        { text: "학년 / 반 / 번호", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: `${plan.meta.grade}      반      번` },
        { text: "이름 / 모둠", borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: "이름:                 (      모둠)" },
      ],
    },
  ];
  parts.push(buildTable(ids, [20, 30, 18, 32], studentInfoRows, { repeatHeader: false }));

  // 1. Pre-trip curiosity / inquiry question
  parts.push(
    buildParagraph(
      ids,
      isElementary
        ? "1. 떠나기 전! 오늘 꼭 알아보고 싶은 궁금한 점"
        : "1. 사전 탐구 질문 및 교과 연계 목표",
      { charPrId: 3, paraPrId: 3 }
    )
  );
  const preRows: TableRowSpec[] = [
    {
      rowHeight: 2800,
      cells: [
        {
          text: isElementary
            ? `• ${plan.meta.placeName}에서 가장 보고 싶거나 궁금한 것은 무엇인가요?\n\n`
            : `• 교과 학습 내용과 연결해 ${plan.meta.placeName}에서 집중 탐구할 핵심 질문을 작성하세요.\n\n`,
        },
      ],
    },
  ];
  parts.push(buildTable(ids, [100], preRows, { repeatHeader: false }));

  // 2. Field Inquiry Missions derived from schedule
  parts.push(
    buildParagraph(
      ids,
      isElementary ? "2. 현장 탐구 미션 (보고 · 듣고 · 기록해요)" : "2. 현장 관찰 및 주제 탐구 기록",
      { charPrId: 3, paraPrId: 3 }
    )
  );

  const activitySlots = plan.schedule
    .filter((s) => !/집결|이동|중식|복귀|귀가|하차/.test(s.activity))
    .slice(0, 3);

  const missionPrompts =
    activitySlots.length >= 2
      ? activitySlots.map((slot, idx) => ({
          step: `미션 ${idx + 1}`,
          topic: `${slot.location}\n(${slot.activity.slice(0, 26)})`,
          guide: isElementary
            ? "새롭게 알게 된 사실이나 신기했던 점을 적어 보세요."
            : "핵심 원리·역사적 의의 또는 현장 자료의 특징을 분석해 기록하세요.",
        }))
      : [
          {
            step: "미션 1",
            topic: `${plan.meta.placeName}\n대표 전시·체험`,
            guide: isElementary
              ? "가장 흥미로웠던 전시물 이름과 특징을 적어 보세요."
              : "핵심 전시물·유적의 원리 또는 배경을 정리하세요.",
          },
          {
            step: "미션 2",
            topic: "모둠 협동 탐구\n공통 발견",
            guide: isElementary
              ? "모둠 친구들과 함께 찾은 중요한 사실은 무엇인가요?"
              : "모둠 토론을 통해 도출한 핵심 시사점을 기록하세요.",
          },
          {
            step: "미션 3",
            topic: "우리 생활·교과\n연결하기",
            guide: isElementary
              ? "오늘 배운 내용이 우리 일상생활과 어떻게 연결될까요?"
              : "교과 개념 또는 희망 진로와 연계해 확장할 주제를 정리하세요.",
          },
        ];

  const missionRows: TableRowSpec[] = [
    {
      isHeader: true,
      cells: [
        { text: "단계" },
        { text: "탐구 장소 · 주제" },
        { text: "현장 관찰 및 탐구 기록" },
      ],
    },
    ...missionPrompts.map((m) => ({
      rowHeight: 3400,
      cells: [
        { text: m.step, borderFillId: 3, charPrId: 4, paraPrId: 7 },
        { text: m.topic, paraPrId: 7 },
        { text: `${m.guide}\n\n` },
      ],
    })),
  ];
  parts.push(buildTable(ids, [12, 26, 62], missionRows));

  // 3. Student Safety Pledge Checklist
  parts.push(
    buildParagraph(ids, "3. 나의 현장 안전 약속 체크", { charPrId: 3, paraPrId: 3 })
  );
  const pledgeRows: TableRowSpec[] = [
    {
      cells: [
        { text: "[  ] 전세버스 탑승 시 안전띠를 끝까지 착용했습니다.", paraPrId: 8 },
        { text: "[  ] 모둠 친구와 함께 이동하고 집합 시각을 지켰습니다.", paraPrId: 8 },
      ],
    },
    {
      cells: [
        { text: "[  ] 관람·체험 장소에서 뛰지 않고 공공 예절을 지켰습니다.", paraPrId: 8 },
        { text: "[  ] 쓰레기를 스스로 정리하고 깨끗하게 사용했습니다.", paraPrId: 8 },
      ],
    },
  ];
  parts.push(buildTable(ids, [50, 50], pledgeRows, { repeatHeader: false }));

  // 4. Reflection / Sketch box
  parts.push(
    buildParagraph(
      ids,
      isElementary
        ? "4. 가장 기억에 남는 장면 그리기 & 느낀 점"
        : "4. 현장체험학습 종합 성찰 및 소감",
      { charPrId: 3, paraPrId: 3 }
    )
  );
  const reflectionRows: TableRowSpec[] = isElementary
    ? [
        {
          rowHeight: 5800,
          cells: [
            { text: "[가장 기억에 남는 장면을 그림이나 마인드맵으로 표현해 보세요]", paraPrId: 7, charPrId: 6 },
            { text: "[오늘 체험을 통해 느낀 점과 더 알고 싶은 점]\n\n\n\n", paraPrId: 8, charPrId: 6 },
          ],
        },
      ]
    : [
        {
          rowHeight: 4600,
          cells: [
            {
              text: "[체험 전 예상과 달라진 점, 교과·진로 연계 소감 및 향후 탐구 계획을 자유롭게 서술하세요]\n\n\n\n",
              paraPrId: 8,
              charPrId: 6,
            },
          ],
        },
      ];
  parts.push(
    buildTable(ids, isElementary ? [48, 52] : [100], reflectionRows, {
      repeatHeader: false,
    })
  );

  return parts;
}
