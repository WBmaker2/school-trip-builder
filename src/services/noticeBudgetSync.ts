import type { FieldTripPlan } from "../types/fieldTrip";
import { calculateBudgetSummary, formatKrw } from "./budgetCalculator";

/**
 * Synchronizes Tab 4 (Parent Notice summary row & mobile alert text)
 * with the live deterministic per-student cost whenever Tab 3 budget changes.
 */
export function syncParentNoticeBudget(plan: FieldTripPlan): FieldTripPlan {
  if (plan.autoSyncNoticeBudget === false) return plan;

  const summary = calculateBudgetSummary(
    plan.budgetItems,
    plan.meta.studentCount,
    plan.meta.teacherCount,
    plan.roundUpTo100
  );

  const formattedPerStudent = formatKrw(summary.perStudentCost);
  const updatedSummaryValue = `1인당 약 ${formattedPerStudent} (수익자부담경비, 학교지원금 ${formatKrw(summary.schoolSupport)} 제외·추후 정산 확정)`;

  let foundCostRow = false;
  const nextSummaryItems = plan.parentNotice.summaryItems.map((item) => {
    if (/경비|비용|예산|참가비/.test(item.label)) {
      foundCostRow = true;
      return { ...item, value: updatedSummaryValue };
    }
    return item;
  });

  if (!foundCostRow) {
    nextSummaryItems.push({ label: "예상 경비", value: updatedSummaryValue });
  }

  // Update the cost line inside mobileAlertText cleanly
  const mobileCostRegex = /(•\s*예상\s*경비\s*:\s*[^\n]*)/;
  const replacementLine = `• 예상 경비: 1인당 약 ${formattedPerStudent} (학교지원금 제외, 추후 확정 안내)`;
  const nextMobileAlertText = mobileCostRegex.test(plan.parentNotice.mobileAlertText)
    ? plan.parentNotice.mobileAlertText.replace(mobileCostRegex, replacementLine)
    : plan.parentNotice.mobileAlertText.replace(
        /1인당\s*약\s*[0-9,]+원/,
        `1인당 약 ${formattedPerStudent}`
      );

  return {
    ...plan,
    parentNotice: {
      ...plan.parentNotice,
      summaryItems: nextSummaryItems,
      mobileAlertText: nextMobileAlertText,
    },
  };
}
