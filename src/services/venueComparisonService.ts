import { z } from "zod";
import type {
  BusAccessRating,
  RainyDaySuitability,
  VenueComparisonItem,
  VenueComparisonReport,
} from "../types/comparison";
import type { FieldTripFormInput, UnitPricePresets } from "../types/fieldTrip";
import {
  buildInitialBudgetItems,
  calculateBudgetSummary,
  DEFAULT_UNIT_PRICE_PRESETS,
} from "./budgetCalculator";
import {
  callGeminiInteraction,
  extractTextFromInteraction,
  GeminiApiError,
  parseCitationsFromInteraction,
  parseJsonSafely,
} from "./geminiClient";
import { scanTextForPii } from "./piiSanitizer";

const comparisonCandidateRawSchema = z.object({
  placeName: z.string().min(1),
  regionOrAddress: z.string().default("주소 확인 필요"),
  studentGroupFee: z.coerce.number().min(0).default(3000),
  teacherFreeAdmission: z.boolean().default(true),
  closedDays: z.string().default("매주 월요일(예상·확인필요)"),
  busAccessRating: z.enum(["우수", "보통", "확인필요"]).default("보통"),
  busParkingNote: z.string().default("대형버스 주차 가능 여부 사전 확인"),
  nearestHospital: z.string().default("인근 종합병원 응급실 사전 확인"),
  rainyDaySuitability: z
    .enum(["실내 가능", "부분 실내", "야외 중심"])
    .default("부분 실내"),
  curriculumLink: z.string().default("교과 연계 현장체험학습"),
  pros: z.array(z.string()).default([]),
  cons: z.array(z.string()).default([]),
});

const comparisonResponseSchema = z.object({
  candidates: z.array(comparisonCandidateRawSchema).min(2).max(3),
  recommendedIndex: z.coerce.number().int().min(0).max(2).default(0),
  selectionReason: z.string().default(""),
});

const COMPARISON_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    candidates: {
      type: "array",
      minItems: 2,
      maxItems: 3,
      items: {
        type: "object",
        properties: {
          placeName: { type: "string" },
          regionOrAddress: { type: "string" },
          studentGroupFee: { type: "number" },
          teacherFreeAdmission: { type: "boolean" },
          closedDays: { type: "string" },
          busAccessRating: { type: "string", enum: ["우수", "보통", "확인필요"] },
          busParkingNote: { type: "string" },
          nearestHospital: { type: "string" },
          rainyDaySuitability: {
            type: "string",
            enum: ["실내 가능", "부분 실내", "야외 중심"],
          },
          curriculumLink: { type: "string" },
          pros: { type: "array", items: { type: "string" } },
          cons: { type: "array", items: { type: "string" } },
        },
        required: [
          "placeName",
          "regionOrAddress",
          "studentGroupFee",
          "teacherFreeAdmission",
          "closedDays",
          "busAccessRating",
          "busParkingNote",
          "nearestHospital",
          "rainyDaySuitability",
          "curriculumLink",
          "pros",
          "cons",
        ],
      },
    },
    recommendedIndex: { type: "integer" },
    selectionReason: { type: "string" },
  },
  required: ["candidates", "recommendedIndex", "selectionReason"],
};

/**
 * Computes exact deterministic 1-student cost for a candidate venue
 * using the shared budget calculator (never relies on LLM math).
 */
export function computeCandidatePerStudentCost(
  form: FieldTripFormInput,
  candidate: {
    placeName: string;
    studentGroupFee: number;
    teacherFreeAdmission: boolean;
  },
  presets: UnitPricePresets = DEFAULT_UNIT_PRICE_PRESETS
): number {
  const candidateForm: FieldTripFormInput = {
    ...form,
    placeName: candidate.placeName,
    waypoints: [],
  };
  const items = buildInitialBudgetItems(
    candidateForm,
    {
      studentGroupFee: Math.max(0, Math.round(candidate.studentGroupFee)),
      studentFeeNote: `${form.schoolLevel} 단체 요금 기준`,
      teacherFreeAdmission: candidate.teacherFreeAdmission,
      teacherFee: candidate.teacherFreeAdmission ? 0 : Math.max(0, Math.round(candidate.studentGroupFee)),
      estimatedMealUnitPrice: presets.mealUnitPrice,
    },
    presets
  );
  const summary = calculateBudgetSummary(
    items,
    form.studentCount,
    form.teacherCount,
    true
  );
  return summary.perStudentCost;
}

/**
 * Compares 2-3 candidate field trip venues in a SINGLE Google Search + JSON Schema call
 * to conserve free monthly grounding quota, then deterministically computes per-student cost.
 */
export async function compareCandidateVenues(
  apiKey: string,
  form: FieldTripFormInput,
  candidateNames: string[],
  presets: UnitPricePresets = DEFAULT_UNIT_PRICE_PRESETS
): Promise<VenueComparisonReport> {
  const cleanedNames = candidateNames
    .map((n) => n.trim())
    .filter((n) => n.length > 0)
    .slice(0, 3);

  if (cleanedNames.length < 2) {
    throw new Error("비교할 후보지를 최소 2곳 이상 입력해 주세요.");
  }

  for (let i = 0; i < cleanedNames.length; i += 1) {
    const pii = scanTextForPii(cleanedNames[i], `candidate[${i}]`, `후보지 ${i + 1}`);
    if (pii.length > 0) {
      throw new Error(`개인정보 보호 차단: ${pii[0].message}`);
    }
  }

  const prompt = [
    `당신은 대한민국 학교 현장체험학습 장소 선정 협의 지원 AI입니다.`,
    `아래 조건에 맞추어 ${cleanedNames.length}개 후보지를 Google 검색으로 최신 정보(단체 입장료, 휴관일, 대형버스 주차, 인근 응급실, 우천 실내 여부, 교육과정 연계)를 조사하고 JSON으로 비교 분석해 주세요.`,
    "",
    `- 학교급/학년: ${form.schoolLevel} ${form.grade}`,
    `- 인원: 학생 ${form.studentCount}명, 인솔교사 ${form.teacherCount}명`,
    `- 출발 지역: ${form.departureRegion || "수도권"}`,
    `- 예정일: ${form.tripDate} (${form.tripDuration ?? "당일"})`,
    `- 비교 후보지 목록:`,
    ...cleanedNames.map((name, idx) => `  ${idx + 1}. ${name}`),
    "",
    `요구사항:`,
    `1. candidates 배열은 입력한 순서대로 정확히 ${cleanedNames.length}개 항목을 반환하세요.`,
    `2. studentGroupFee는 숫자(원, 무료면 0)만 적으세요.`,
    `3. busAccessRating은 "우수" | "보통" | "확인필요", rainyDaySuitability는 "실내 가능" | "부분 실내" | "야외 중심" 중 하나만 사용하세요.`,
    `4. pros와 cons는 각각 2~3개의 간결한 한국어 문장으로 작성하세요.`,
    `5. recommendedIndex(0~${cleanedNames.length - 1})와 학년 협의록에 바로 쓸 수 있는 공문체 selectionReason(2~3문장)을 작성하세요.`,
  ].join("\n");

  let interaction;
  try {
    interaction = await callGeminiInteraction(apiKey, {
      input: prompt,
      system_instruction:
        "한국 초·중·고 교사의 현장체험학습 사전 협의용 객관적 비교 데이터를 JSON으로만 출력하세요. 추측한 수치에는 비고에 확인 필요를 명시하세요.",
      tools: [{ type: "google_search" }],
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: COMPARISON_JSON_SCHEMA,
      },
      thinking_level: "medium",
    });
  } catch (err) {
    // Graceful fallback if API rejects tools + response_format combined (400)
    if (err instanceof GeminiApiError && err.code === "BAD_REQUEST") {
      interaction = await callGeminiInteraction(apiKey, {
        input: `${prompt}\n\n반드시 순수 JSON 객체만 출력하고 설명 문장은 생략하세요.`,
        system_instruction: "순수 JSON 객체만 출력하세요.",
        tools: [{ type: "google_search" }],
        thinking_level: "medium",
      });
    } else {
      throw err;
    }
  }

  const rawText = extractTextFromInteraction(interaction);
  const parsedJson = parseJsonSafely<unknown>(rawText);
  const validated = comparisonResponseSchema.parse(parsedJson);
  const { search: citations } = parseCitationsFromInteraction(interaction);

  const candidates: VenueComparisonItem[] = validated.candidates.map((c) => ({
    placeName: c.placeName,
    regionOrAddress: c.regionOrAddress,
    studentGroupFee: Math.max(0, Math.round(c.studentGroupFee)),
    teacherFreeAdmission: c.teacherFreeAdmission,
    estimatedPerStudentCost: computeCandidatePerStudentCost(form, c, presets),
    closedDays: c.closedDays,
    busAccessRating: c.busAccessRating as BusAccessRating,
    busParkingNote: c.busParkingNote,
    nearestHospital: c.nearestHospital,
    rainyDaySuitability: c.rainyDaySuitability as RainyDaySuitability,
    curriculumLink: c.curriculumLink,
    pros: c.pros.length > 0 ? c.pros : ["단체 교육 프로그램 및 안전 인프라 양호"],
    cons: c.cons.length > 0 ? c.cons : ["성수기 사전 단체 예약 필수"],
  }));

  const safeRecIdx = Math.min(
    Math.max(0, validated.recommendedIndex),
    candidates.length - 1
  );

  return {
    schoolName: form.schoolName || "○○학교",
    schoolLevel: form.schoolLevel,
    grade: form.grade,
    studentCount: form.studentCount,
    teacherCount: form.teacherCount,
    tripDate: form.tripDate,
    departureRegion: form.departureRegion,
    candidates,
    recommendedIndex: safeRecIdx,
    selectedIndex: safeRecIdx,
    selectionReason:
      validated.selectionReason.trim() ||
      `교육과정 연계성, 대형버스 승하차 안전성, 우천 시 실내 대안 및 1인당 경비 효율을 종합 검토한 결과 '${candidates[safeRecIdx].placeName}'을(를) 최종 후보지로 선정함.`,
    citations,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Built-in 3-venue sample comparison so teachers can experience the full
 * comparison & 협의록 .hwpx workflow even without an API key.
 */
export function createSampleComparisonReport(
  form: FieldTripFormInput,
  presets: UnitPricePresets = DEFAULT_UNIT_PRICE_PRESETS
): VenueComparisonReport {
  const rawCandidates: Array<Omit<VenueComparisonItem, "estimatedPerStudentCost">> = [
    {
      placeName: "국립과천과학관",
      regionOrAddress: "경기도 과천시 상하벌로 110",
      studentGroupFee: 2000,
      teacherFreeAdmission: true,
      closedDays: "매주 월요일, 1월 1일, 설·추석 당일",
      busAccessRating: "우수",
      busParkingNote: "대형버스 전용 주차구역(약 80면) 및 안전 보행통로 확보",
      nearestHospital: "한림대학교성심병원 응급의료센터 (차량 약 12분)",
      rainyDaySuitability: "실내 가능",
      curriculumLink: "과학·실과·SW(미래상상SF관·자연사관·천체투영관 연계)",
      pros: [
        "대규모 실내 상설전시관으로 우천·미세먼지 시에도 정상 운영 가능",
        "단체 입장료가 저렴하고 인솔교사 무료 입장 적용",
        "전세버스 승하차 구역과 중앙홀 동선이 평탄하여 안전함",
      ],
      cons: [
        "봄·가을 현장체험학습 성수기 단체 예약 조기 마감 주의",
        "천체투영관 등 인기 체험관은 사전 별도 예약 필요",
      ],
    },
    {
      placeName: "용인 한국민속촌",
      regionOrAddress: "경기도 용인시 기흥구 민속촌로 90",
      studentGroupFee: 18000,
      teacherFreeAdmission: false,
      closedDays: "연중무휴 (기상특보 시 야외 공연 변동)",
      busAccessRating: "우수",
      busParkingNote: "대형 관광버스 전용 주차장 완비 (정문 도보 3분)",
      nearestHospital: "용인세브란스병원 응급진료센터 (차량 약 14분)",
      rainyDaySuitability: "야외 중심",
      curriculumLink: "사회·역사(조선시대 생활사·전통 공예·농악 체험 연계)",
      pros: [
        "전통 가옥·민속 공연 등 생동감 있는 살아있는 역사 체험 가능",
        "단체 식사 공간(장터·단체식당) 수용 규모가 큼",
      ],
      cons: [
        "야외 도보 비중이 높아 우천·폭염 시 대체 동선 확보 필요",
        "단체 입장료 단가가 상대적으로 높아 1인당 수익자부담경비 상승",
      ],
    },
    {
      placeName: "국립중앙박물관",
      regionOrAddress: "서울특별시 용산구 서빙고로 137",
      studentGroupFee: 0,
      teacherFreeAdmission: true,
      closedDays: "1월 1일, 설·추석 당일 (상설전시관 연중 개관)",
      busAccessRating: "보통",
      busParkingNote: "대형버스 주차장 예약제 운영(성수기 혼잡 시간대 사전 배정 필수)",
      nearestHospital: "순천향대학교 서울병원 응급실 (차량 약 11분)",
      rainyDaySuitability: "실내 가능",
      curriculumLink: "사회·역사·미술(선사~조선 국보 유물 및 어린이박물관 연계)",
      pros: [
        "상설전시관 무료 관람으로 학부모 경비 부담 최소화",
        "쾌적한 실내 전시 환경 및 우수 교육 해설 프로그램 제공",
      ],
      cons: [
        "도심 교통 정체 및 성수기 대형버스 승하차 대기 시간 발생 가능",
        "도시락 취식 구역 혼잡도 사전 확인 필요",
      ],
    },
  ];

  const candidates: VenueComparisonItem[] = rawCandidates.map((c) => ({
    ...c,
    estimatedPerStudentCost: computeCandidatePerStudentCost(form, c, presets),
  }));

  return {
    schoolName: form.schoolName || "한빛초등학교",
    schoolLevel: form.schoolLevel,
    grade: form.grade,
    studentCount: form.studentCount,
    teacherCount: form.teacherCount,
    tripDate: form.tripDate,
    departureRegion: form.departureRegion || "경기도 성남시 분당구",
    candidates,
    recommendedIndex: 0,
    selectedIndex: 0,
    selectionReason:
      "3개 후보지의 교육과정 연계성, 우천 시 실내 운영 안정성, 대형버스 주차 안전성 및 1인당 수익자부담경비를 종합 비교한 결과, 실내 전시 인프라가 우수하고 학부모 경비 부담이 합리적인 '국립과천과학관'을 최종 체험학습 장소로 선정함.",
    citations: [
      {
        title: "국립과천과학관 공식 안내",
        url: "https://www.sciencecenter.go.kr/",
      },
      {
        title: "한국민속촌 단체 관람 안내",
        url: "https://www.koreanfolk.co.kr/",
      },
      {
        title: "국립중앙박물관 관람 안내",
        url: "https://www.museum.go.kr/",
      },
    ],
    generatedAt: new Date().toISOString(),
  };
}
