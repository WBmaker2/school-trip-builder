import { describe, expect, it } from "vitest";
import {
  calculateSettlementSummary,
  exportSettlementToCsv,
} from "../services/settlementCalculator";
import { createSampleFieldTripPlan } from "../services/samplePlan";

describe("settlementCalculator", () => {
  it("computes exact planned vs actual totals, school support execution, and per-student refund", () => {
    const plan = createSampleFieldTripPlan();
    // Sample plan:
    // Planned total = 3,019,000 | School support = 239,000 | Parent planned = 2,780,000
    // Per student collected (100-won rounded) = 23,200 -> 23,200 * 120 = 2,784,000
    // Suppose student ticket actual spent is 120,000 instead of 180,000 (saved 60,000)
    const items = plan.budgetItems.map((item) =>
      item.id === "budget-student-ticket"
        ? { ...item, actualAmount: 120000, settlementNote: "결석 및 추가 할인" }
        : item
    );

    const result = calculateSettlementSummary(items, 120, 6, true);
    expect(result.plannedTotal).toBe(3019000);
    expect(result.actualTotal).toBe(2959000);
    expect(result.totalBalance).toBe(60000);
    expect(result.parentCollectedTotal).toBe(2784000);
    expect(result.parentActual).toBe(2720000);
    expect(result.parentBalance).toBe(64000);
    // 64,000 / 120 = 533.33 -> floored to 10 KRW = 530
    expect(result.perStudentRefund).toBe(530);
  });

  it("exports UTF-8 BOM settlement CSV with planned, actual, and balance columns", () => {
    const plan = createSampleFieldTripPlan();
    const summary = calculateSettlementSummary(plan.budgetItems, 120, 6, true);
    const csv = exportSettlementToCsv(plan.budgetItems, summary, {
      placeName: plan.meta.placeName,
      tripDate: plan.meta.tripDate,
      studentCount: 120,
    });

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("예산액(원),실집행액(원),잔액(원)");
    expect(csv).toContain("1인당 징수액 / 실집행액 / 환불(정산)액");
  });
});
