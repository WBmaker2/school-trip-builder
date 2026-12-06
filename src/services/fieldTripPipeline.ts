import {
  fieldTripPlanJsonSchema,
  stage2VenueInfoJsonSchema,
  stage2VenueInfoZodSchema,
  stage3SynthesisZodSchema,
} from "../schemas/geminiSchemas";
import {
  getTripDays,
  type FieldTripFormInput,
  type FieldTripPlan,
  type RequerySection,
  type Stage1MapsResult,
  type Stage2VenueInfo,
  type StageProgress,
  type UnitPricePresets,
} from "../types/fieldTrip";
import {
  buildInitialBudgetItems,
  calculateBudgetSummary,
  calculateRecommendedBuses,
  formatKrw,
} from "./budgetCalculator";
import { generateDefaultBusAssignments } from "./busAssignment";
import {
  callGeminiInteraction,
  extractTextFromInteraction,
  GEMINI_MODEL,
  GeminiApiError,
  parseCitationsFromInteraction,
  parseJsonSafely,
} from "./geminiClient";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function getActiveWaypoints(form: FieldTripFormInput) {
  return (form.waypoints ?? []).filter((w) => w.placeName.trim().length > 0);
}

function buildStage1Prompt(form: FieldTripFormInput): string {
  const totalPeople = form.studentCount + form.teacherCount;
  const busCount =
    form.busCountOverride && form.busCountOverride > 0
      ? form.busCountOverride
      : calculateRecommendedBuses(form.studentCount, form.teacherCount);
  const tripDays = getTripDays(form.tripDuration);
  const waypoints = getActiveWaypoints(form);

  const stopsList =
    waypoints.length > 0
      ? `Primary destination: "${form.placeName}" (Day 1)\nAdditional waypoints:\n${waypoints
          .map((w, i) => `- Stop ${i + 2} (Day ${w.day}): "${w.placeName}"`)
          .join("\n")}`
      : `Destination: "${form.placeName}"`;

  const overnightLine =
    tripDays > 1
      ? `\nOvernight trip (${tripDays} days / ${tripDays - 1} nights). Accommodation: "${
          form.accommodation?.name?.trim() || "Major school-group resort/hotel near destination"
        }". Include nearby 24-hour emergency hospital from both the venues and the accommodation.`
      : "";

  return `Provide factual location and safety logistics in South Korea for a school field trip departing from "${form.departureRegion}" for ${totalPeople} people (${form.studentCount} students and ${form.teacherCount} teachers, traveling by ${busCount} large 45-seat charter buses).
${stopsList}${overnightLine}

Include concrete, verified Google Maps place names and details for:
1) Exact street address and area overview of the destination(s)
2) Large charter bus parking lots and safe student drop-off/pick-up zones nearby
3) Group-friendly restaurants or cafeterias suitable for student groups nearby
4) Nearest emergency room / general hospital (종합병원 응급실) with approximate distance and driving time
5) Restrooms, wheelchair/stroller accessibility, and gathering plazas.`;
}

function buildStage2Prompt(form: FieldTripFormInput): string {
  const waypoints = getActiveWaypoints(form);
  const tripDays = getTripDays(form.tripDuration);
  const allPlacesText =
    waypoints.length > 0
      ? `${form.placeName} 및 추가 경유지(${waypoints.map((w) => `${w.day}일차 ${w.placeName}`).join(", ")})`
      : form.placeName;

  return `"${allPlacesText}" (${form.tripDate} 출발, ${form.tripDuration ?? "당일"} ${tripDays}일 일정) 학교 단체 현장체험학습 기준 최신 공식 운영 정보를 검색해 JSON으로 정리해줘.
반드시 확인할 항목:
- 학생(${form.schoolLevel} ${form.grade}, ${form.studentCount}명) 전체 코스 합산 단체 입장료(1인 원화 정수, 무료면 0) 및 장소별 할인 조건 요약
- 인솔교사(${form.teacherCount}명) 무료 입장 여부 및 교사 입장료(원화 정수)
- 공식 운영시간 및 정기 휴무일(${form.tripDate} 요일 휴관 여부 주의)
- 학교 단체 사전 예약 방법과 공식 홈페이지/예약 URL
- 우천 시 실내 관람 가능 여부 및 우천 대책 메모
- 인근 학생 단체 1식 예상 단가(원화 정수, 예: 10000)`;
}

function buildStage3Prompt(
  form: FieldTripFormInput,
  stage1: Stage1MapsResult,
  stage2: Stage2VenueInfo,
  estimatedPerStudentText: string
): string {
  const busCount =
    form.busCountOverride && form.busCountOverride > 0
      ? form.busCountOverride
      : calculateRecommendedBuses(form.studentCount, form.teacherCount);

  const schoolLabel = form.schoolName.trim() || "○○학교";
  const year = form.tripDate ? form.tripDate.slice(0, 4) : String(new Date().getFullYear());
  const tripDuration = form.tripDuration ?? "당일";
  const tripDays = getTripDays(tripDuration);
  const waypoints = getActiveWaypoints(form);

  const waypointDescription =
    waypoints.length > 0
      ? `${form.placeName} (1일차 대표) + 경유지: ${waypoints
          .map((w) => `${w.day}일차 ${w.placeName}`)
          .join(", ")}`
      : form.placeName;

  const overnightInstructions =
    tripDays > 1
      ? `6. 숙박형(${tripDuration}) 일정이므로 1일차~${tripDays}일차까지 각 일차별로 4~6개 행(day: 1..${tripDays})을 작성하고, safety.overnightSafety(숙소명, 점호·취침 시각, 야간 순찰 계획, 화재·비상 대피 요령)를 반드시 구체적으로 작성하세요.`
      : `6. 당일 일정이므로 schedule의 모든 행은 day: 1로 설정하고 6~8개 행으로 작성하세요.`;

  return `당신은 대한민국 초·중·고등학교 현장체험학습 업무를 지원하는 베테랑 교무행정 전문가입니다.
아래 [입력 조건], [Stage 1 Google Maps 실측 조사 결과], [Stage 2 최신 공식 요금·운영 검색 결과]만을 근거로 삼아 학교 내부 결재용 공문 표준 현장체험학습 기본계획서, 안전 매뉴얼, 학부모 가정통신문 JSON을 작성해 주세요.

[작성 원칙]
1. 반드시 대한민국 학교 공문서 개조식 스타일(명사형 종결, 간결·명확한 행정 문체)을 따르세요.
2. Stage 1과 Stage 2에서 확인된 주소, 주차장, 식당, 응급실, 휴무일, 예약 정보를 정확히 한국어로 번역·정리하고, 확인되지 않은 사실이나 개인 전화번호는 절대 지어내지 마세요.
3. 예산 합계 계산은 앱이 결정론적으로 처리하므로, 가정통신문 요약의 예상 경비는 안내된 추정치(${estimatedPerStudentText})를 참고해 "예상 경비(추후 최종 확정)"로 안내하세요.
4. 일정표는 출발 시간(${form.startTime})부터 귀교 시간(${form.endTime})까지 이동·안전교육·관람·식사·인원점검·귀교 흐름이 자연스럽게 이어지도록 작성하세요.
5. ${form.deepSafetyReview ? "정밀 안전검토 모드입니다. 차량 승하차 동선, 미아 방지, 식품안전(알레르기), 응급 이송 절차, 우천/미세먼지 대책을 특히 구체적으로 작성하세요." : "현장 실무에 바로 쓸 수 있도록 핵심 안전 수칙을 명확히 정리하세요."}
${overnightInstructions}

[입력 조건]
- 학교명: ${schoolLabel}
- 학년도/일정: ${year}학년도 / ${form.tripDate} 출발 [${tripDuration}] (${form.startTime} ~ ${form.endTime})
- 체험학습 코스: ${waypointDescription}
- 숙소(숙박형인 경우): ${tripDays > 1 ? form.accommodation?.name?.trim() || "지정 숙박시설" : "해당 없음(당일)"}
- 출발 지역: ${form.departureRegion}
- 대상: ${form.schoolLevel} ${form.grade} 학생 ${form.studentCount}명, 인솔교사 ${form.teacherCount}명 (총 ${form.studentCount + form.teacherCount}명)
- 전세버스: ${busCount}대 (45인승 기준)
- 식사 방식: ${form.mealOption}
- 여행자보험 가입: ${form.includeInsurance ? "포함" : "미포함"}
- 교사 추가 요청사항: ${form.specialNotes.trim() || "없음"}

[Stage 1: Google Maps 공간·안전 조사 결과]
${stage1.rawText || "(지도 조사 원문 없음 — 장소명 기준으로 현장 확인 필요 표기)"}
확인된 Google Maps 장소 목록:
${stage1.placeCitations.map((c) => `- ${c.name} (${c.url})`).join("\n") || "- 없음"}

[Stage 2: 최신 요금·운영 검색 결과]
- 공식 명칭: ${stage2.officialName || form.placeName}
- 학생 단체 입장료: ${stage2.studentGroupFee}원 (${stage2.studentFeeNote})
- 인솔교사 무료 여부: ${stage2.teacherFreeAdmission ? "무료" : `${stage2.teacherFee}원`}
- 운영시간: ${stage2.operatingHours}
- 정기 휴무일: ${stage2.closedDays}
- 사전 예약 방법: ${stage2.reservationMethod} (${stage2.reservationUrl || "URL 미확인"})
- 우천 시 실내 관람 가능: ${stage2.indoorAvailableOnRain ? "가능" : "제한적"} (${stage2.rainyDayNote})`;
}

export async function runStage1Maps(
  apiKey: string,
  form: FieldTripFormInput
): Promise<Stage1MapsResult> {
  const start = performance.now();
  const mapTool =
    form.coords && Number.isFinite(form.coords.lat) && Number.isFinite(form.coords.lng)
      ? {
          type: "google_maps" as const,
          latitude: form.coords.lat,
          longitude: form.coords.lng,
        }
      : { type: "google_maps" as const };

  const interaction = await callGeminiInteraction(apiKey, {
    input: buildStage1Prompt(form),
    tools: [mapTool],
    thinking_level: "minimal",
  });

  const rawText = extractTextFromInteraction(interaction);
  const { maps } = parseCitationsFromInteraction(interaction);

  return {
    rawText,
    placeCitations: maps,
    fetchedAt: new Date().toISOString(),
    durationMs: Math.round(performance.now() - start),
  };
}

export async function runStage2Search(
  apiKey: string,
  form: FieldTripFormInput
): Promise<Stage2VenueInfo> {
  const start = performance.now();
  const prompt = buildStage2Prompt(form);

  let interaction;
  try {
    interaction = await callGeminiInteraction(apiKey, {
      input: prompt,
      tools: [{ type: "google_search" }],
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: stage2VenueInfoJsonSchema as unknown as Record<string, unknown>,
      },
      thinking_level: "minimal",
    });
  } catch (err) {
    if (err instanceof GeminiApiError && err.code === "BAD_REQUEST") {
      interaction = await callGeminiInteraction(apiKey, {
        input: `${prompt}\n\n반드시 다른 설명 없이 아래 키를 가진 순수 JSON 객체 하나만 출력해줘: officialName, studentGroupFee(숫자), studentFeeNote, teacherFreeAdmission(불리언), teacherFee(숫자), operatingHours, closedDays, reservationMethod, reservationUrl, indoorAvailableOnRain(불리언), rainyDayNote, estimatedMealUnitPrice(숫자).`,
        tools: [{ type: "google_search" }],
        thinking_level: "minimal",
      });
    } else {
      throw err;
    }
  }

  const rawText = extractTextFromInteraction(interaction);
  const { search } = parseCitationsFromInteraction(interaction);
  const parsedJson = parseJsonSafely<Record<string, unknown>>(rawText);
  const validated = stage2VenueInfoZodSchema.parse(parsedJson);

  return {
    ...validated,
    officialName: validated.officialName || form.placeName,
    urlCitations: search,
    fetchedAt: new Date().toISOString(),
    durationMs: Math.round(performance.now() - start),
  };
}

export async function runStage3Synthesis(
  apiKey: string,
  form: FieldTripFormInput,
  stage1: Stage1MapsResult,
  stage2: Stage2VenueInfo,
  presets: UnitPricePresets
): Promise<{ plan: FieldTripPlan; durationMs: number }> {
  const start = performance.now();

  const initialBudgetItems = buildInitialBudgetItems(form, stage2, presets);
  const initialSummary = calculateBudgetSummary(
    initialBudgetItems,
    form.studentCount,
    form.teacherCount,
    true
  );
  const estimatedPerStudentText = `1인당 약 ${formatKrw(initialSummary.perStudentCost)} (총 예산 ${formatKrw(initialSummary.totalBudget)} 중 학교지원금 ${formatKrw(initialSummary.schoolSupport)} 제외)`;

  const interaction = await callGeminiInteraction(apiKey, {
    input: buildStage3Prompt(form, stage1, stage2, estimatedPerStudentText),
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: fieldTripPlanJsonSchema as unknown as Record<string, unknown>,
    },
    thinking_level: form.deepSafetyReview ? "high" : "medium",
  });

  const rawText = extractTextFromInteraction(interaction);
  const parsedJson = parseJsonSafely<Record<string, unknown>>(rawText);
  const validated = stage3SynthesisZodSchema.parse(parsedJson);

  const busCount =
    form.busCountOverride && form.busCountOverride > 0
      ? form.busCountOverride
      : calculateRecommendedBuses(form.studentCount, form.teacherCount);

  const tripDuration = form.tripDuration ?? "당일";
  const tripDays = getTripDays(tripDuration);
  const waypoints = getActiveWaypoints(form);
  const now = new Date().toISOString();

  const safetyWithOvernight =
    tripDays > 1 && !validated.safety.overnightSafety
      ? {
          ...validated.safety,
          overnightSafety: {
            accommodationName: form.accommodation?.name?.trim() || "지정 숙박시설",
            curfewTime: "22:00 호실별 인원 점호 및 취침",
            nightPatrolPlan:
              "층별 인솔교사 2인 1조 교대 순찰(22:00~익일 06:30), 복도 비상연락망 및 당직실 운영",
            fireEvacuationNote:
              "입실 직후 객실별 비상구·완강기·소화기 위치 확인, 화재 경보 시 엘리베이터 사용 금지 및 야외 집결지 대피",
          },
        }
      : validated.safety;

  const plan: FieldTripPlan = {
    id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: now,
    updatedAt: now,
    modelUsed: GEMINI_MODEL,
    thinkingLevel: form.deepSafetyReview ? "high" : "medium",
    approvalLine: "4step",
    autoSyncNoticeBudget: true,
    meta: {
      schoolName: form.schoolName.trim(),
      placeName: stage2.officialName || form.placeName,
      waypoints,
      departureRegion: form.departureRegion.trim(),
      tripDate: form.tripDate,
      tripDuration,
      tripDays,
      startTime: form.startTime,
      endTime: form.endTime,
      schoolLevel: form.schoolLevel,
      grade: form.grade.trim(),
      studentCount: form.studentCount,
      teacherCount: form.teacherCount,
      mealOption: form.mealOption,
      includeInsurance: form.includeInsurance,
      busCount,
      accommodationName:
        tripDays > 1 ? form.accommodation?.name?.trim() || undefined : undefined,
    },
    venueSummary: {
      operatingHours: stage2.operatingHours,
      closedDays: stage2.closedDays,
      reservationMethod: stage2.reservationMethod,
      reservationUrl: stage2.reservationUrl,
      teacherFreeAdmission: stage2.teacherFreeAdmission,
      studentFeeNote: stage2.studentFeeNote,
      indoorAvailableOnRain: stage2.indoorAvailableOnRain,
    },
    document: validated.document,
    schedule: validated.schedule.map((item, idx) => ({
      ...item,
      day: item.day ?? 1,
      id: `sch-${idx + 1}`,
    })),
    staffRoles: validated.staffRoles.map((role, idx) => ({
      ...role,
      id: `role-${idx + 1}`,
    })),
    safety: safetyWithOvernight,
    budgetItems: initialBudgetItems,
    roundUpTo100: true,
    parentNotice: validated.parentNotice,
    busAssignments: generateDefaultBusAssignments(
      form.studentCount,
      form.teacherCount,
      busCount,
      form.grade.trim()
    ),
    citations: {
      maps: stage1.placeCitations,
      search: stage2.urlCitations,
    },
    cache: {
      stage1,
      stage2,
    },
  };

  return {
    plan,
    durationMs: Math.round(performance.now() - start),
  };
}

/**
 * Full 3-stage pipeline:
 * Stage 1 (Maps) + Stage 2 (Search) in parallel, with automatic sequential fallback on 429,
 * followed by Stage 3 (Korean Official Document JSON Synthesis).
 */
export async function runFullFieldTripPipeline(
  apiKey: string,
  form: FieldTripFormInput,
  presets: UnitPricePresets,
  onProgress: (progress: StageProgress) => void
): Promise<FieldTripPlan> {
  let progress: StageProgress = {
    stage1Status: "running",
    stage2Status: "running",
    stage3Status: "idle",
  };
  onProgress(progress);

  let stage1: Stage1MapsResult | null = null;
  let stage2: Stage2VenueInfo | null = null;

  const [res1, res2] = await Promise.allSettled([
    runStage1Maps(apiKey, form),
    runStage2Search(apiKey, form),
  ]);

  let hitRateLimit = false;

  if (res1.status === "fulfilled") {
    stage1 = res1.value;
    progress = { ...progress, stage1Status: "done", stage1Ms: stage1.durationMs };
  } else if (res1.reason instanceof GeminiApiError && res1.reason.code === "RATE_LIMIT") {
    hitRateLimit = true;
    progress = { ...progress, stage1Status: "idle", usedSequentialFallback: true };
  } else {
    progress = { ...progress, stage1Status: "error" };
    onProgress(progress);
    throw res1.reason;
  }

  if (res2.status === "fulfilled") {
    stage2 = res2.value;
    progress = { ...progress, stage2Status: "done", stage2Ms: stage2.durationMs };
  } else if (res2.reason instanceof GeminiApiError && res2.reason.code === "RATE_LIMIT") {
    hitRateLimit = true;
    progress = { ...progress, stage2Status: "idle", usedSequentialFallback: true };
  } else {
    progress = { ...progress, stage2Status: "error" };
    onProgress(progress);
    throw res2.reason;
  }

  onProgress(progress);

  if (hitRateLimit) {
    if (!stage1) {
      await wait(1400);
      progress = { ...progress, stage1Status: "running", usedSequentialFallback: true };
      onProgress(progress);
      stage1 = await runStage1Maps(apiKey, form);
      progress = { ...progress, stage1Status: "done", stage1Ms: stage1.durationMs };
      onProgress(progress);
    }
    if (!stage2) {
      await wait(1400);
      progress = { ...progress, stage2Status: "running", usedSequentialFallback: true };
      onProgress(progress);
      stage2 = await runStage2Search(apiKey, form);
      progress = { ...progress, stage2Status: "done", stage2Ms: stage2.durationMs };
      onProgress(progress);
    }
  }

  if (!stage1 || !stage2) {
    throw new GeminiApiError("UNKNOWN", "조사 단계 결과를 불러오지 못했습니다.");
  }

  progress = { ...progress, stage3Status: "running" };
  onProgress(progress);

  const { plan, durationMs } = await runStage3Synthesis(
    apiKey,
    form,
    stage1,
    stage2,
    presets
  );

  progress = { ...progress, stage3Status: "done", stage3Ms: durationMs };
  onProgress(progress);

  return plan;
}

/**
 * Selective section re-query to preserve free monthly Maps/Search grounding quota.
 */
export async function reRunPlanSection(
  apiKey: string,
  form: FieldTripFormInput,
  currentPlan: FieldTripPlan,
  section: RequerySection,
  presets: UnitPricePresets,
  onProgress: (progress: StageProgress) => void
): Promise<FieldTripPlan> {
  const cachedStage1: Stage1MapsResult = currentPlan.cache?.stage1 ?? {
    rawText: [
      `Venue address: ${currentPlan.safety.venueAddress}`,
      `Bus parking: ${currentPlan.safety.busParking.map((b) => `${b.name} (${b.detail})`).join("; ")}`,
      `Restaurants: ${currentPlan.safety.nearbyRestaurants.map((r) => `${r.name} (${r.detail})`).join("; ")}`,
      `Hospitals: ${currentPlan.safety.emergencyHospitals.map((h) => `${h.name} (${h.detail})`).join("; ")}`,
    ].join("\n"),
    placeCitations: currentPlan.citations.maps,
    fetchedAt: currentPlan.updatedAt,
    durationMs: 0,
  };

  const cachedStage2: Stage2VenueInfo = currentPlan.cache?.stage2 ?? {
    officialName: currentPlan.meta.placeName,
    studentGroupFee:
      currentPlan.budgetItems.find((b) => b.category === "입장·체험비" && !b.isSchoolFunded)
        ?.unitPrice ?? 3000,
    studentFeeNote: currentPlan.venueSummary.studentFeeNote,
    teacherFreeAdmission: currentPlan.venueSummary.teacherFreeAdmission,
    teacherFee: 0,
    operatingHours: currentPlan.venueSummary.operatingHours,
    closedDays: currentPlan.venueSummary.closedDays,
    reservationMethod: currentPlan.venueSummary.reservationMethod,
    reservationUrl: currentPlan.venueSummary.reservationUrl,
    indoorAvailableOnRain: currentPlan.venueSummary.indoorAvailableOnRain,
    rainyDayNote: currentPlan.safety.rainyDayPlan,
    estimatedMealUnitPrice: presets.mealUnitPrice,
    urlCitations: currentPlan.citations.search,
    fetchedAt: currentPlan.updatedAt,
    durationMs: 0,
  };

  let stage1 = cachedStage1;
  let stage2 = cachedStage2;

  if (section === "maps") {
    onProgress({ stage1Status: "running", stage2Status: "done", stage3Status: "idle" });
    stage1 = await runStage1Maps(apiKey, form);
    onProgress({
      stage1Status: "done",
      stage1Ms: stage1.durationMs,
      stage2Status: "done",
      stage3Status: "running",
    });
  } else if (section === "search") {
    onProgress({ stage1Status: "done", stage2Status: "running", stage3Status: "idle" });
    stage2 = await runStage2Search(apiKey, form);
    onProgress({
      stage1Status: "done",
      stage2Status: "done",
      stage2Ms: stage2.durationMs,
      stage3Status: "running",
    });
  } else {
    onProgress({ stage1Status: "done", stage2Status: "done", stage3Status: "running" });
  }

  const { plan: regenerated, durationMs } = await runStage3Synthesis(
    apiKey,
    form,
    stage1,
    stage2,
    presets
  );

  onProgress({
    stage1Status: "done",
    stage1Ms: stage1.durationMs,
    stage2Status: "done",
    stage2Ms: stage2.durationMs,
    stage3Status: "done",
    stage3Ms: durationMs,
  });

  return {
    ...regenerated,
    id: currentPlan.id,
    createdAt: currentPlan.createdAt,
    approvalLine: currentPlan.approvalLine ?? "4step",
    autoSyncNoticeBudget: currentPlan.autoSyncNoticeBudget ?? true,
    budgetItems:
      section === "search" ? regenerated.budgetItems : currentPlan.budgetItems,
    roundUpTo100: currentPlan.roundUpTo100,
    busAssignments: currentPlan.busAssignments ?? regenerated.busAssignments,
  };
}
