import type { FieldTripPlan } from "../../types/fieldTrip";
import { sanitizeFilenameSegment } from "../hwpx/xmlEscape";

const FONT_KO = "맑은 고딕";
const COLOR_NAVY = "1E3A8A";
const COLOR_BLUE = "1D4ED8";
const COLOR_SLATE_DARK = "0F172A";
const COLOR_SLATE = "334155";
const COLOR_MUTED = "64748B";
const COLOR_BG = "F8FAFC";
const COLOR_WHITE = "FFFFFF";
const COLOR_EMERALD = "047857";
const COLOR_AMBER = "B45309";
const COLOR_RED = "B91C1C";

type PptxInstance = InstanceType<typeof import("pptxgenjs").default>;
type PptxSlide = ReturnType<PptxInstance["addSlide"]>;

function addHeaderChrome(
  slide: PptxSlide,
  slideNumber: number,
  totalSlides: number,
  category: string,
  title: string,
  accentHex = COLOR_NAVY
) {
  slide.background = { color: COLOR_BG };

  // Top accent bar
  slide.addShape("rect", {
    x: 0,
    y: 0,
    w: 13.33,
    h: 0.14,
    fill: { color: accentHex },
    line: { color: accentHex },
  });

  // Category pill label & title
  slide.addText(category, {
    x: 0.7,
    y: 0.42,
    w: 8.5,
    h: 0.35,
    fontFace: FONT_KO,
    fontSize: 13,
    bold: true,
    color: accentHex,
  });

  slide.addText(title, {
    x: 0.7,
    y: 0.76,
    w: 11.8,
    h: 0.6,
    fontFace: FONT_KO,
    fontSize: 26,
    bold: true,
    color: COLOR_SLATE_DARK,
  });

  // Subtle divider line
  slide.addShape("rect", {
    x: 0.7,
    y: 1.44,
    w: 11.93,
    h: 0.02,
    fill: { color: "CBD5E1" },
    line: { color: "CBD5E1" },
  });

  // Footer
  slide.addText(`현장체험학습 출발 전 안전교육  |  ${slideNumber} / ${totalSlides}`, {
    x: 0.7,
    y: 7.05,
    w: 11.93,
    h: 0.3,
    align: "right",
    fontFace: FONT_KO,
    fontSize: 11,
    color: COLOR_MUTED,
  });
}

function clampText(input: string, maxChars: number): string {
  const cleaned = (input || "").replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxChars) return cleaned;
  return `${cleaned.slice(0, Math.max(1, maxChars - 1))}…`;
}

function addBulletCard(
  slide: PptxSlide,
  x: number,
  y: number,
  w: number,
  h: number,
  heading: string,
  items: string[],
  accentHex = COLOR_NAVY
) {
  slide.addShape("roundRect", {
    x,
    y,
    w,
    h,
    rectRadius: 0.12,
    fill: { color: COLOR_WHITE },
    line: { color: "E2E8F0", pt: 1 },
  });

  slide.addText(clampText(heading, 42), {
    x: x + 0.3,
    y: y + 0.24,
    w: w - 0.6,
    h: 0.42,
    fontFace: FONT_KO,
    fontSize: 17,
    bold: true,
    color: accentHex,
  });

  const maxLineChars = w > 8 ? 110 : 62;
  const textRuns = items.slice(0, 6).map((line) => ({
    text: `• ${clampText(line, maxLineChars)}`,
    options: {
      breakLine: true,
      paraSpaceAfter: 7,
    },
  }));

  slide.addText(textRuns, {
    x: x + 0.3,
    y: y + 0.76,
    w: w - 0.6,
    h: h - 0.95,
    fontFace: FONT_KO,
    fontSize: 14.5,
    color: COLOR_SLATE,
    valign: "top",
  });
}

/**
 * Generates an 8-slide (or 9-slide for overnight trips) 16:9 Korean safety briefing deck (.pptx)
 * entirely in the browser using dynamically imported pptxgenjs.
 */
export async function buildSafetyDeckBuffer(
  plan: FieldTripPlan
): Promise<Uint8Array> {
  const mod = await import("pptxgenjs");
  const PptxGenJS = mod.default;
  const pptx = new PptxGenJS();

  pptx.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 in
  pptx.author = plan.meta.schoolName || "현장체험학습 기안서 빌더";
  pptx.title = `${plan.meta.grade} 현장체험학습(${plan.meta.placeName}) 출발 전 안전교육`;
  pptx.subject = "학교 현장체험학습 사전 안전교육 자료";

  const schoolLabel = plan.meta.schoolName || "우리 학교";
  const hasOvernight = Boolean(plan.safety.overnightSafety);
  const totalSlides = hasOvernight ? 9 : 8;
  let slideIdx = 1;

  // Slide 1: Cover
  {
    const slide = pptx.addSlide();
    slide.background = { color: COLOR_NAVY };

    slide.addShape("roundRect", {
      x: 0.75,
      y: 0.85,
      w: 11.83,
      h: 5.8,
      rectRadius: 0.16,
      fill: { color: COLOR_WHITE },
      line: { color: COLOR_WHITE },
    });

    slide.addText(`${schoolLabel}  |  ${plan.meta.schoolLevel} ${plan.meta.grade}`, {
      x: 1.3,
      y: 1.45,
      w: 10.7,
      h: 0.45,
      fontFace: FONT_KO,
      fontSize: 18,
      bold: true,
      color: COLOR_BLUE,
    });

    slide.addText("현장체험학습 출발 전 안전교육", {
      x: 1.3,
      y: 2.1,
      w: 10.7,
      h: 0.95,
      fontFace: FONT_KO,
      fontSize: 38,
      bold: true,
      color: COLOR_SLATE_DARK,
    });

    slide.addText(`${plan.meta.placeName} (${plan.meta.tripDuration ?? "당일"})`, {
      x: 1.3,
      y: 3.15,
      w: 10.7,
      h: 0.6,
      fontFace: FONT_KO,
      fontSize: 22,
      bold: true,
      color: COLOR_NAVY,
    });

    const metaSummary = [
      `• 일시: ${plan.meta.tripDate} (${plan.meta.startTime} ~ ${plan.meta.endTime})`,
      `• 장소: ${plan.safety.venueAddress}`,
      `• 참가: 학생 ${plan.meta.studentCount}명 · 인솔교사 ${plan.meta.teacherCount}명 · 전세버스 ${plan.meta.busCount}대`,
    ].join("\n");

    slide.addText(metaSummary, {
      x: 1.3,
      y: 4.15,
      w: 10.7,
      h: 1.8,
      fontFace: FONT_KO,
      fontSize: 16,
      color: COLOR_SLATE,
      paraSpaceAfter: 8,
    });
  }

  // Slide 2: Schedule & Course Overview
  {
    slideIdx += 1;
    const slide = pptx.addSlide();
    addHeaderChrome(
      slide,
      slideIdx,
      totalSlides,
      "01. 오늘의 코스 및 일정",
      `${plan.meta.placeName} 주요 활동 일정`
    );

    const schedulePreview = plan.schedule.slice(0, 7);
    const tableRows = [
      [
        { text: "시간", options: { bold: true, fill: { color: "E2E8F0" }, align: "center" as const } },
        { text: "주요 활동", options: { bold: true, fill: { color: "E2E8F0" }, align: "center" as const } },
        { text: "장소", options: { bold: true, fill: { color: "E2E8F0" }, align: "center" as const } },
        { text: "핵심 안전 약속", options: { bold: true, fill: { color: "E2E8F0" }, align: "center" as const } },
      ],
      ...schedulePreview.map((row) => [
        {
          text: (plan.meta.tripDays ?? 1) > 1 ? `${row.day ?? 1}일차 ${row.timeRange}` : row.timeRange,
          options: { align: "center" as const },
        },
        { text: clampText(row.activity, 36) },
        { text: clampText(row.location, 18), options: { align: "center" as const } },
        { text: clampText(row.safetyNote, 40) },
      ]),
    ];

    slide.addTable(tableRows, {
      x: 0.7,
      y: 1.72,
      w: 11.93,
      colW: [2.1, 3.8, 2.2, 3.83],
      rowH: 0.56,
      fontFace: FONT_KO,
      fontSize: 12.5,
      color: COLOR_SLATE_DARK,
      border: { pt: 1, color: "CBD5E1" },
      fill: { color: COLOR_WHITE },
      valign: "middle",
      margin: [4, 7, 4, 7],
    });
  }

  // Slide 3: Charter Bus Safety
  {
    slideIdx += 1;
    const slide = pptx.addSlide();
    addHeaderChrome(
      slide,
      slideIdx,
      totalSlides,
      "02. 교통 · 전세버스 안전",
      "전세버스 탑승 및 주행 중 필수 안전 수칙",
      COLOR_BLUE
    );

    addBulletCard(
      slide,
      0.7,
      1.75,
      5.8,
      4.9,
      "승·하차 및 주행 중 약속",
      [
        "차량이 완전히 정차한 뒤 인솔교사 안내에 따라 차례로 승·하차합니다.",
        "좌석에 앉자마자 전 좌석 안전띠를 반드시 착용합니다.",
        "주행 중 자리 이동, 일어서기, 창밖으로 손·머리 내밀기를 절대 금지합니다.",
        "멀미가 심한 학생은 출발 30분 전 미리 알리고 앞좌석에 앉습니다.",
      ],
      COLOR_BLUE
    );

    addBulletCard(
      slide,
      6.83,
      1.75,
      5.8,
      4.9,
      "비상 탈출 요령 (탑승 직후 확인)",
      [
        "차량 앞·뒤 소화기와 비상 탈출용 망치(형광 표시) 위치를 눈으로 확인합니다.",
        "비상 시 비상망치로 유리창의 모서리 부분을 강하게 타격해 탈출합니다.",
        "하차 후 주차장 내에서는 차량 뒤로 지나가지 않고 안전선 내 2열로 이동합니다.",
        `대형버스 하차 구역: ${plan.safety.busParking[0]?.name || "지정 대형버스 주차장"}`,
      ],
      COLOR_AMBER
    );
  }

  // Slide 4: Group Movement & Rally Rules
  {
    slideIdx += 1;
    const slide = pptx.addSlide();
    addHeaderChrome(
      slide,
      slideIdx,
      totalSlides,
      "03. 이동 및 집결 약속",
      "모둠 활동과 인원 점검은 안전의 기본입니다",
      COLOR_EMERALD
    );

    addBulletCard(
      slide,
      0.7,
      1.75,
      11.93,
      2.35,
      "이동·집결 4대 원칙",
      [
        "항상 모둠(친구 2~4명)과 함께 움직이며, 혼자 대열에서 이탈하지 않습니다.",
        "화장실에 갈 때는 반드시 선생님과 모둠 친구에게 먼저 알리고 함께 다녀옵니다.",
        "출발 전 · 도착 후 · 점심시간 · 귀교 전 총 4회 호차별 인원 점검에 빠르게 협조합니다.",
      ],
      COLOR_EMERALD
    );

    const rolesSummary = plan.staffRoles
      .slice(0, 4)
      .map((r) => `${r.roleName} (${r.assignedCount}명): ${r.responsibilities[0] || "학생 안전 지도"}`);

    addBulletCard(
      slide,
      0.7,
      4.35,
      11.93,
      2.35,
      "인솔교사 역할 안내 (도움이 필요할 때 바로 찾아가세요)",
      rolesSummary.length > 0
        ? rolesSummary
        : ["담임교사 및 안전·보건 인솔교사가 전 일정 함께 동행합니다."],
      COLOR_NAVY
    );
  }

  // Slide 5: Venue Etiquette & Facilities
  {
    slideIdx += 1;
    const slide = pptx.addSlide();
    addHeaderChrome(
      slide,
      slideIdx,
      totalSlides,
      "04. 관람 예절 및 시설 안내",
      `${plan.meta.placeName}에서 지켜야 할 공공 예절`
    );

    addBulletCard(
      slide,
      0.7,
      1.75,
      5.8,
      4.9,
      "전시관 · 체험장 안전 예절",
      [
        "실내 전시관·계단·에스컬레이터에서는 뛰지 않고 손잡이를 잡고 걸어갑니다.",
        "전시물·체험 기기는 안내 문구에 따라 바르게 사용하고 함부로 만지지 않습니다.",
        "다른 관람객을 배려해 조용한 목소리로 이야기하고 차례를 지킵니다.",
        "음식물은 지정된 식사 구역에서만 먹고 쓰레기는 스스로 분리배출합니다.",
      ],
      COLOR_NAVY
    );

    const mealLocation =
      plan.safety.nearbyRestaurants[0]?.name || `${plan.meta.mealOption} 지정 구역`;
    addBulletCard(
      slide,
      6.83,
      1.75,
      5.8,
      4.9,
      "식사 · 화장실 · 편의시설 안내",
      [
        `식사 방식 및 구역: ${plan.meta.mealOption} — ${mealLocation}`,
        `화장실·편의시설: ${plan.safety.restroomsAndAccessibility.slice(0, 110)}`,
        "식사 전 반드시 손을 씻고, 식품 알레르기가 있는 학생은 먹기 전 선생님께 확인받습니다.",
      ],
      COLOR_EMERALD
    );
  }

  // Slide 6: Lost Child & Emergency Response
  {
    slideIdx += 1;
    const slide = pptx.addSlide();
    addHeaderChrome(
      slide,
      slideIdx,
      totalSlides,
      "05. 미아 방지 · 응급 대처",
      "길을 잃거나 몸이 아플 때는 침착하게 이렇게 행동해요",
      COLOR_RED
    );

    addBulletCard(
      slide,
      0.7,
      1.75,
      5.8,
      4.9,
      "일행과 떨어졌을 때 3단계 (멈추기·생각하기·도움받기)",
      [
        "1단계(멈추기): 당황해서 멀리 이동하지 말고 그 자리에 잠시 멈춰 주변을 살핍니다.",
        "2단계(도움받기): 가까운 안내데스크 직원이나 보안요원에게 학교명·학년을 알립니다.",
        "3단계(연락하기): 학생 안전카드에 적힌 학교·인솔교사 연락처로 전화를 부탁합니다.",
        "모르는 사람을 따라 차량이나 인적이 드문 곳으로 절대 이동하지 않습니다.",
      ],
      COLOR_RED
    );

    const hospital = plan.safety.emergencyHospitals[0];
    const emergencyList = [
      hospital
        ? `최단거리 응급의료기관: ${hospital.name} (${hospital.distanceOrNote || hospital.detail})`
        : "인근 종합병원 응급실 사전 연계 완료",
      ...plan.safety.emergencyContacts
        .slice(0, 3)
        .map((c) => `${c.label}: ${c.number}`),
      "어지럼증·복통·찰과상이 생기면 참지 말고 즉시 담임·보건 선생님께 알립니다.",
    ];

    addBulletCard(
      slide,
      6.83,
      1.75,
      5.8,
      4.9,
      "응급의료기관 및 비상 연락망",
      emergencyList,
      COLOR_AMBER
    );
  }

  // Slide 7: Rainy Day & Fine Dust
  {
    slideIdx += 1;
    const slide = pptx.addSlide();
    addHeaderChrome(
      slide,
      slideIdx,
      totalSlides,
      "06. 기상 변화 대응",
      "비·미세먼지·화재 경보 시 행동 요령",
      COLOR_AMBER
    );

    addBulletCard(
      slide,
      0.7,
      1.75,
      11.93,
      2.35,
      "우천 및 미세먼지 대책",
      [
        plan.safety.rainyDayPlan,
        "우천 시 우산 끝이 친구 얼굴에 닿지 않게 조심하고, 미끄러운 바닥·계단에서 서행합니다.",
      ],
      COLOR_AMBER
    );

    addBulletCard(
      slide,
      0.7,
      4.35,
      11.93,
      2.35,
      "다중이용시설 화재·지진 발생 시",
      [
        "화재 경보가 울리면 엘리베이터를 절대 타지 않고 낮은 자세로 비상계단을 이용합니다.",
        "젖은 손수건이나 옷소매로 코와 입을 막고 인솔교사의 유도에 따라 야외 광장으로 대피합니다.",
      ],
      COLOR_RED
    );
  }

  // Optional Slide 8: Overnight Safety (only for 1박 2일 / 2박 3일)
  if (hasOvernight && plan.safety.overnightSafety) {
    slideIdx += 1;
    const slide = pptx.addSlide();
    addHeaderChrome(
      slide,
      slideIdx,
      totalSlides,
      "07. 숙박형 안전 · 야간 생활지도",
      `${plan.safety.overnightSafety.accommodationName} 숙소 안전 수칙`,
      COLOR_NAVY
    );

    addBulletCard(
      slide,
      0.7,
      1.75,
      11.93,
      4.9,
      "숙박 시설 필수 약속",
      [
        `취침 및 점호 시각: ${plan.safety.overnightSafety.curfewTime}`,
        `야간 생활지도: ${plan.safety.overnightSafety.nightPatrolPlan}`,
        `화재·비상 대피: ${plan.safety.overnightSafety.fireEvacuationNote}`,
        "입실 후 객실 비상구·소화기·완강기 위치를 반드시 확인하고, 야간 무단 이탈을 금지합니다.",
      ],
      COLOR_NAVY
    );
  }

  // Final Slide: Preparations & Safety Pledge
  {
    slideIdx += 1;
    const slide = pptx.addSlide();
    addHeaderChrome(
      slide,
      slideIdx,
      totalSlides,
      `${hasOvernight ? "08" : "07"}. 준비물 및 출발 전 다짐`,
      "즐겁고 안전한 현장체험학습을 함께 만들어요!",
      COLOR_EMERALD
    );

    addBulletCard(
      slide,
      0.7,
      1.75,
      5.8,
      4.9,
      "꼭 챙겨야 할 준비물",
      plan.parentNotice.preparationItems.length > 0
        ? plan.parentNotice.preparationItems
        : ["필기도구, 물(텀블러), 편한 복장과 운동화, 개인 상비약"],
      COLOR_BLUE
    );

    addBulletCard(
      slide,
      6.83,
      1.75,
      5.8,
      4.9,
      "우리 반 안전 다짐 4가지",
      [
        "하나, 차량 탑승 시 전 좌석 안전띠를 꼭 매겠습니다.",
        "둘, 항상 모둠 친구와 함께 다니고 집합 시각을 지키겠습니다.",
        "셋, 공공장소 예절을 지키며 배려하고 협력하겠습니다.",
        "넷, 위험하거나 몸이 아프면 즉시 선생님께 알리겠습니다.",
      ],
      COLOR_EMERALD
    );
  }

  const output = await pptx.write({ outputType: "uint8array" });
  return output instanceof Uint8Array
    ? output
    : new Uint8Array(output as ArrayBuffer);
}

export function getSafetyDeckFilename(plan: FieldTripPlan): string {
  const place = sanitizeFilenameSegment(plan.meta.placeName);
  const grade = sanitizeFilenameSegment(plan.meta.grade);
  return `현장체험학습_사전안전교육_${grade}_${place}.pptx`;
}

export async function downloadSafetyDeckPptx(plan: FieldTripPlan): Promise<string> {
  const bytes = await buildSafetyDeckBuffer(plan);
  const buffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  });
  const filename = getSafetyDeckFilename(plan);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
