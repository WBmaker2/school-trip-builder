import { describe, expect, it } from "vitest";
import {
  buildInitialBudgetItems,
  calculateBudgetSummary,
  calculateRecommendedBuses,
  exportBudgetToCsv,
} from "../services/budgetCalculator";
import { DEFAULT_FORM_INPUT } from "../services/samplePlan";
import type { BudgetItem } from "../types/fieldTrip";

describe("budgetCalculator", () => {
  it("recommends ceiling((students + teachers) / 40) charter buses", () => {
    expect(calculateRecommendedBuses(120, 6)).toBe(4); // 126 / 40 = 3.15 -> 4
    expect(calculateRecommendedBuses(76, 4)).toBe(2); // 80 / 40 = 2
    expect(calculateRecommendedBuses(40, 1)).toBe(2); // 41 / 40 = 1.025 -> 2
    expect(calculateRecommendedBuses(0, 0)).toBe(0);
  });

  it("computes exact totals and per-student cost with zero rounding error for 120 students, 6 free teachers, 4 buses", () => {
    const items: BudgetItem[] = [
      {
        id: "bus",
        category: "교통비",
        itemName: "전세버스 임차료",
        unitPrice: 650000,
        quantity: 4,
        unit: "대",
        note: "",
        isSchoolFunded: false,
      },
      {
        id: "student-ticket",
        category: "입장·체험비",
        itemName: "학생 단체 입장료",
        unitPrice: 1500,
        quantity: 120,
        unit: "명",
        note: "",
        isSchoolFunded: false,
      },
      {
        id: "teacher-ticket",
        category: "입장·체험비",
        itemName: "인솔교사 입장료",
        unitPrice: 0,
        quantity: 6,
        unit: "명",
        note: "무료",
        isSchoolFunded: true,
      },
      {
        id: "insurance",
        category: "보험·안전",
        itemName: "여행자보험",
        unitPrice: 1500,
        quantity: 126,
        unit: "명",
        note: "학교지원",
        isSchoolFunded: true,
      },
      {
        id: "kit",
        category: "보험·안전",
        itemName: "구급약품",
        unitPrice: 50000,
        quantity: 1,
        unit: "식",
        note: "학교지원",
        isSchoolFunded: true,
      },
    ];

    // Bus = 2,600,000 | Student tickets = 180,000 | Insurance = 189,000 | Kit = 50,000
    // Total = 3,019,000 | School support = 239,000 | Parent burden = 2,780,000
    // Per student exact = ceil(2,780,000 / 120) = ceil(23166.666...) = 23,167
    // Rounded up to 100 = 23,200
    const summaryExact = calculateBudgetSummary(items, 120, 6, false);
    expect(summaryExact.recommendedBusCount).toBe(4);
    expect(summaryExact.totalBudget).toBe(3019000);
    expect(summaryExact.schoolSupport).toBe(239000);
    expect(summaryExact.parentTotalBurden).toBe(2780000);
    expect(summaryExact.perStudentRaw).toBe(23167);
    expect(summaryExact.perStudentCost).toBe(23167);

    const summaryRounded = calculateBudgetSummary(items, 120, 6, true);
    expect(summaryRounded.perStudentCost).toBe(23200);
  });

  it("builds initial budget items reflecting mealOption and teacherFreeAdmission", () => {
    const items = buildInitialBudgetItems(
      { ...DEFAULT_FORM_INPUT, mealOption: "단체식당", includeInsurance: true },
      {
        studentGroupFee: 2000,
        studentFeeNote: "단체 할인",
        teacherFreeAdmission: true,
        teacherFee: 4000,
        estimatedMealUnitPrice: 11000,
      }
    );

    const teacherTicket = items.find((i) => i.id === "budget-teacher-ticket");
    const studentMeal = items.find((i) => i.id === "budget-meal-student");
    expect(teacherTicket?.unitPrice).toBe(0);
    expect(studentMeal?.unitPrice).toBe(11000);
    expect(studentMeal?.quantity).toBe(120);
  });

  it("exports UTF-8 BOM CSV with proper Korean headers and summary rows", () => {
    const items = buildInitialBudgetItems(DEFAULT_FORM_INPUT);
    const summary = calculateBudgetSummary(items, 120, 6, true);
    const csv = exportBudgetToCsv(items, summary, {
      placeName: "국립과천과학관",
      tripDate: "2026-10-15",
      studentCount: 120,
      teacherCount: 6,
    });

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("구분,항목명,단가(원),수량,단위,소계(원),재원구분,산출근거 및 비고");
    expect(csv).toContain("학생 1인당 수익자부담경비");
    expect(csv).toContain(String(summary.perStudentCost));
  });

  it("scales charter bus days, accommodation nights, and meal counts for 1박 2일 overnight trips", () => {
    const items = buildInitialBudgetItems(
      {
        ...DEFAULT_FORM_INPUT,
        tripDuration: "1박 2일",
        mealOption: "단체식당",
        accommodation: {
          name: "경주 보문 리조트",
          unitPricePerNight: 55000,
        },
      },
      {
        studentGroupFee: 4000,
        studentFeeNote: "경주 통합 관람료",
        teacherFreeAdmission: true,
        teacherFee: 0,
        estimatedMealUnitPrice: 12000,
      }
    );

    const bus = items.find((i) => i.id === "budget-bus");
    const accomStudent = items.find((i) => i.id === "budget-accom-student");
    const mealStudent = items.find((i) => i.id === "budget-meal-student");

    // 2 days * 650,000 = 1,300,000 per bus
    expect(bus?.unitPrice).toBe(1300000);
    // 1 night * 55,000 per student
    expect(accomStudent?.unitPrice).toBe(55000);
    expect(accomStudent?.category).toBe("숙박비");
    // 1박 2일 => 3 meals * 12,000 = 36,000 per student
    expect(mealStudent?.unitPrice).toBe(36000);
  });
});
