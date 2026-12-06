import type { BudgetItem, SettlementSummary } from "../types/fieldTrip";
import {
  calculateBudgetSummary,
  calculateItemSubtotal,
} from "./budgetCalculator";

/**
 * Returns the actual executed amount for a row; falls back to planned subtotal when unset.
 */
export function getItemActualAmount(item: BudgetItem): number {
  if (
    typeof item.actualAmount === "number" &&
    Number.isFinite(item.actualAmount)
  ) {
    return Math.max(0, Math.round(item.actualAmount));
  }
  return calculateItemSubtotal(item);
}

/**
 * Deterministic post-trip settlement calculator.
 * Computes planned vs actual totals, school support execution, parent collected total,
 * remaining balance, and per-student refund amount.
 */
export function calculateSettlementSummary(
  items: BudgetItem[],
  studentCount: number,
  teacherCount: number,
  roundUpTo100 = true
): SettlementSummary {
  const safeStudents = Math.max(1, Math.floor(studentCount));
  const planned = calculateBudgetSummary(
    items,
    studentCount,
    teacherCount,
    roundUpTo100
  );

  let actualTotal = 0;
  let schoolActual = 0;

  for (const item of items) {
    const actual = getItemActualAmount(item);
    actualTotal += actual;
    if (item.isSchoolFunded) {
      schoolActual += actual;
    }
  }

  const parentActual = Math.max(0, actualTotal - schoolActual);
  const perStudentCollected = planned.perStudentCost;
  const parentCollectedTotal = perStudentCollected * safeStudents;

  const totalBalance = planned.totalBudget - actualTotal;
  const parentBalance = parentCollectedTotal - parentActual;

  const perStudentActual = Math.ceil(parentActual / safeStudents);
  // Refund per student (floor to nearest 10 KRW when positive so school does not over-refund)
  const rawRefund = parentBalance / safeStudents;
  const perStudentRefund =
    rawRefund >= 0
      ? Math.floor(rawRefund / 10) * 10
      : Math.ceil(rawRefund / 10) * 10;

  return {
    plannedTotal: planned.totalBudget,
    actualTotal,
    schoolPlanned: planned.schoolSupport,
    schoolActual,
    parentPlanned: planned.parentTotalBurden,
    parentActual,
    totalBalance,
    parentBalance,
    perStudentCollected,
    perStudentActual,
    perStudentRefund,
    parentCollectedTotal,
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates an Excel-friendly UTF-8 BOM CSV for post-trip budget settlement.
 */
export function exportSettlementToCsv(
  items: BudgetItem[],
  summary: SettlementSummary,
  meta: { placeName: string; tripDate: string; studentCount: number }
): string {
  const headers = [
    "구분",
    "항목명",
    "재원구분",
    "예산액(원)",
    "실집행액(원)",
    "잔액(원)",
    "정산 비고",
  ];

  const rows = items.map((item) => {
    const planned = calculateItemSubtotal(item);
    const actual = getItemActualAmount(item);
    return [
      item.category,
      item.itemName,
      item.isSchoolFunded ? "학교지원금" : "수익자부담",
      planned,
      actual,
      planned - actual,
      item.settlementNote || item.note,
    ];
  });

  const footer: Array<Array<string | number>> = [
    [],
    ["요약", "체험장소", meta.placeName, "체험일", meta.tripDate, "", ""],
    ["요약", "총 예산 / 총 집행 / 잔액", "", summary.plannedTotal, summary.actualTotal, summary.totalBalance, ""],
    ["요약", "수익자 징수 총액 / 실집행 / 잔액", "", summary.parentCollectedTotal, summary.parentActual, summary.parentBalance, `학생 ${meta.studentCount}명 기준`],
    ["요약", "1인당 징수액 / 실집행액 / 환불(정산)액", "", summary.perStudentCollected, summary.perStudentActual, summary.perStudentRefund, "10원 단위 절사 기준"],
  ];

  const body = [headers, ...rows, ...footer]
    .map((row) => row.map(escapeCsvCell).join(","))
    .join("\r\n");

  return `\uFEFF${body}`;
}
