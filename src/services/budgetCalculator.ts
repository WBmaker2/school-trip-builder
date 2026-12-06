import {
  getTripDays,
  type BudgetItem,
  type BudgetSummary,
  type FieldTripFormInput,
  type Stage2VenueInfo,
  type UnitPricePresets,
} from "../types/fieldTrip";

export const DEFAULT_UNIT_PRICE_PRESETS: UnitPricePresets = {
  busUnitPrice: 650000,
  mealUnitPrice: 10000,
  insuranceUnitPrice: 1500,
  accommodationUnitPrice: 55000,
};

/**
 * Recommended 45-seat charter buses with 40 people per bus for safety & comfort.
 */
export function calculateRecommendedBuses(
  studentCount: number,
  teacherCount: number
): number {
  const total = Math.max(0, Math.floor(studentCount)) + Math.max(0, Math.floor(teacherCount));
  if (total === 0) return 0;
  return Math.ceil(total / 40);
}

/**
 * Safe integer subtotal for a single budget row.
 */
export function calculateItemSubtotal(item: Pick<BudgetItem, "unitPrice" | "quantity">): number {
  const unitPrice = Number.isFinite(item.unitPrice) ? Math.max(0, Math.round(item.unitPrice)) : 0;
  const quantity = Number.isFinite(item.quantity) ? Math.max(0, Math.round(item.quantity)) : 0;
  return unitPrice * quantity;
}

/**
 * Deterministic school field trip budget calculator.
 * Never relies on LLM arithmetic.
 */
export function calculateBudgetSummary(
  items: BudgetItem[],
  studentCount: number,
  teacherCount: number,
  roundUpTo100 = true
): BudgetSummary {
  const safeStudents = Math.max(1, Math.floor(studentCount));
  const recommendedBusCount = calculateRecommendedBuses(studentCount, teacherCount);

  let totalBudget = 0;
  let schoolSupport = 0;

  for (const item of items) {
    const sub = calculateItemSubtotal(item);
    totalBudget += sub;
    if (item.isSchoolFunded) {
      schoolSupport += sub;
    }
  }

  const parentTotalBurden = Math.max(0, totalBudget - schoolSupport);
  const perStudentRaw = Math.ceil(parentTotalBurden / safeStudents);
  const perStudentCost = roundUpTo100
    ? Math.ceil(perStudentRaw / 100) * 100
    : perStudentRaw;

  return {
    recommendedBusCount,
    totalBudget,
    schoolSupport,
    parentTotalBurden,
    perStudentRaw,
    perStudentCost,
    roundUpTo100,
  };
}

/**
 * Builds deterministic initial budget line items from user form + Stage 2 grounded unit prices.
 * Supports single-day, multi-waypoint, and overnight (1박 2일 / 2박 3일) trips.
 */
export function buildInitialBudgetItems(
  form: FieldTripFormInput,
  stage2?: Pick<
    Stage2VenueInfo,
    | "studentGroupFee"
    | "studentFeeNote"
    | "teacherFreeAdmission"
    | "teacherFee"
    | "estimatedMealUnitPrice"
  >,
  presets: UnitPricePresets = DEFAULT_UNIT_PRICE_PRESETS
): BudgetItem[] {
  const recommendedBuses = calculateRecommendedBuses(form.studentCount, form.teacherCount);
  const busCount =
    form.busCountOverride && form.busCountOverride > 0
      ? form.busCountOverride
      : recommendedBuses;

  const tripDays = getTripDays(form.tripDuration);
  const nights = Math.max(0, tripDays - 1);
  const waypointCount = (form.waypoints ?? []).filter((w) => w.placeName.trim()).length;

  const studentFee = stage2 ? Math.max(0, Math.round(stage2.studentGroupFee)) : 3000;
  const teacherFree = stage2 ? stage2.teacherFreeAdmission : true;
  const teacherFee = teacherFree ? 0 : Math.max(0, Math.round(stage2?.teacherFee ?? 0));
  const mealUnitPrice =
    stage2 && stage2.estimatedMealUnitPrice > 0
      ? Math.round(stage2.estimatedMealUnitPrice)
      : presets.mealUnitPrice;
  const accommodationUnitPrice =
    form.accommodation?.unitPricePerNight && form.accommodation.unitPricePerNight > 0
      ? Math.round(form.accommodation.unitPricePerNight)
      : presets.accommodationUnitPrice ?? DEFAULT_UNIT_PRICE_PRESETS.accommodationUnitPrice ?? 55000;

  const items: BudgetItem[] = [
    {
      id: "budget-bus",
      category: "교통비",
      itemName:
        tripDays > 1
          ? `전세버스 임차료 (45인승, ${tripDays}일 운행)`
          : "전세버스 임차료 (45인승, 왕복)",
      unitPrice: presets.busUnitPrice * tripDays,
      quantity: busCount,
      unit: "대",
      note:
        tripDays > 1
          ? `일당 ${presets.busUnitPrice.toLocaleString("ko-KR")}원 × ${tripDays}일 / 총 ${form.studentCount + form.teacherCount}명 탑승`
          : `총 ${form.studentCount + form.teacherCount}명 탑승 기준 (차량당 최대 40명 권장)`,
      isSchoolFunded: false,
    },
    {
      id: "budget-student-ticket",
      category: "입장·체험비",
      itemName:
        waypointCount > 0
          ? `${form.placeName} 외 ${waypointCount}곳 학생 단체 입장료`
          : `${form.placeName} 학생 단체 입장료`,
      unitPrice: studentFee,
      quantity: form.studentCount,
      unit: "명",
      note: stage2?.studentFeeNote || `${form.schoolLevel} 단체 요금 기준`,
      isSchoolFunded: false,
    },
    {
      id: "budget-teacher-ticket",
      category: "입장·체험비",
      itemName: "인솔교사 입장료",
      unitPrice: teacherFee,
      quantity: form.teacherCount,
      unit: "명",
      note: teacherFree ? "인솔교사 무료 입장 적용" : "인솔교사 학교회계 지원",
      isSchoolFunded: true,
    },
  ];

  // Overnight accommodation items
  if (nights > 0) {
    const accomName = form.accommodation?.name?.trim() || "지정 숙박시설";
    items.push({
      id: "budget-accom-student",
      category: "숙박비",
      itemName: `학생 숙박비 (${accomName}, ${nights}박)`,
      unitPrice: accommodationUnitPrice * nights,
      quantity: form.studentCount,
      unit: "명",
      note: `1인 1박 ${accommodationUnitPrice.toLocaleString("ko-KR")}원 × ${nights}박 기준`,
      isSchoolFunded: false,
    });
    if (form.teacherCount > 0) {
      items.push({
        id: "budget-accom-teacher",
        category: "숙박비",
        itemName: `인솔교사 숙박비 (${nights}박)`,
        unitPrice: accommodationUnitPrice * nights,
        quantity: form.teacherCount,
        unit: "명",
        note: "교사 여비/학교예산 지원",
        isSchoolFunded: true,
      });
    }
  }

  // Meal items (auto-scaled for multi-day trips)
  if (tripDays > 1 && form.mealOption !== "미포함") {
    const mealCount = tripDays === 2 ? 3 : 5; // 1박2일: 3식(1일 중/석, 2일 조/중 중 3~4식), 2박3일: 5~6식
    items.push({
      id: "budget-meal-student",
      category: "식비",
      itemName: `학생 단체 식비 (${mealCount}식 기준)`,
      unitPrice: mealUnitPrice * mealCount,
      quantity: form.studentCount,
      unit: "명",
      note: `1식 ${mealUnitPrice.toLocaleString("ko-KR")}원 × ${mealCount}식 (조·중·석식, 알레르기 대체식 사전 확인)`,
      isSchoolFunded: false,
    });
    if (form.teacherCount > 0) {
      items.push({
        id: "budget-meal-teacher",
        category: "식비",
        itemName: `인솔교사 식비 (${mealCount}식)`,
        unitPrice: mealUnitPrice * mealCount,
        quantity: form.teacherCount,
        unit: "명",
        note: "교사 여비/학교예산 집행",
        isSchoolFunded: true,
      });
    }
  } else if (form.mealOption === "단체식당") {
    items.push({
      id: "budget-meal-student",
      category: "식비",
      itemName: "중식비 (인근 단체식당)",
      unitPrice: mealUnitPrice,
      quantity: form.studentCount,
      unit: "명",
      note: "단체 식사 예약 기준(알레르기 대체식 사전 확인)",
      isSchoolFunded: false,
    });
    if (form.teacherCount > 0) {
      items.push({
        id: "budget-meal-teacher",
        category: "식비",
        itemName: "인솔교사 중식비",
        unitPrice: mealUnitPrice,
        quantity: form.teacherCount,
        unit: "명",
        note: "교사 여비/학교예산 집행",
        isSchoolFunded: true,
      });
    }
  } else if (form.mealOption === "도시락") {
    items.push({
      id: "budget-lunch-note",
      category: "식비",
      itemName: "중식 (개인 도시락 지참)",
      unitPrice: 0,
      quantity: form.studentCount,
      unit: "명",
      note: "가정 도시락 및 식수 개별 지참",
      isSchoolFunded: false,
    });
  }

  if (form.includeInsurance) {
    const insUnit = presets.insuranceUnitPrice * tripDays;
    items.push({
      id: "budget-insurance",
      category: "보험·안전",
      itemName:
        tripDays > 1
          ? `국내 여행자보험 가입비 (${tripDays}일)`
          : "국내 여행자보험 가입비",
      unitPrice: insUnit,
      quantity: form.studentCount + form.teacherCount,
      unit: "명",
      note: "학생 및 인솔교사 전원 상해·배상책임 보장",
      isSchoolFunded: true,
    });
  }

  items.push({
    id: "budget-safety-kit",
    category: "보험·안전",
    itemName: "구급약품·생수·비상용품",
    unitPrice: 50000 * tripDays,
    quantity: 1,
    unit: "식",
    note: "학교 보건·안전 운영비 지원",
    isSchoolFunded: true,
  });

  return items;
}

export function formatKrw(amount: number): string {
  return `${Math.round(amount).toLocaleString("ko-KR")}원`;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates an Excel-friendly UTF-8 BOM CSV string of the budget table.
 */
export function exportBudgetToCsv(
  items: BudgetItem[],
  summary: BudgetSummary,
  meta: { placeName: string; tripDate: string; studentCount: number; teacherCount: number }
): string {
  const headers = [
    "구분",
    "항목명",
    "단가(원)",
    "수량",
    "단위",
    "소계(원)",
    "재원구분",
    "산출근거 및 비고",
  ];

  const rows = items.map((item) => [
    item.category,
    item.itemName,
    Math.round(item.unitPrice),
    Math.round(item.quantity),
    item.unit,
    calculateItemSubtotal(item),
    item.isSchoolFunded ? "학교지원금" : "수익자부담",
    item.note,
  ]);

  const footerRows: Array<Array<string | number>> = [
    [],
    ["요약", "체험장소", meta.placeName, "일자", meta.tripDate, "", "", ""],
    ["요약", "총 소요 예산", "", "", "", summary.totalBudget, "", ""],
    ["요약", "학교 지원금 합계", "", "", "", summary.schoolSupport, "", ""],
    ["요약", "수익자 부담 총액", "", "", "", summary.parentTotalBurden, "", `학생 ${meta.studentCount}명 기준`],
    [
      "요약",
      "학생 1인당 수익자부담경비",
      "",
      "",
      "",
      summary.perStudentCost,
      "",
      summary.roundUpTo100 ? "100원 단위 절상 적용" : "1원 단위 절상 적용",
    ],
  ];

  const allRows = [headers, ...rows, ...footerRows];
  const csvBody = allRows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
  return `\uFEFF${csvBody}`;
}
