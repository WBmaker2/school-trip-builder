import { describe, expect, it } from "vitest";
import { syncParentNoticeBudget } from "../services/noticeBudgetSync";
import { createSampleFieldTripPlan } from "../services/samplePlan";

describe("noticeBudgetSync", () => {
  it("synchronizes Tab 4 summary row and mobile alert text when Tab 3 budget changes", () => {
    const plan = createSampleFieldTripPlan();
    // Increase student ticket by +1,000원 (1,500 -> 2,500) => per student becomes 24,200원
    const edited = {
      ...plan,
      budgetItems: plan.budgetItems.map((i) =>
        i.id === "budget-student-ticket" ? { ...i, unitPrice: 2500 } : i
      ),
    };

    const synced = syncParentNoticeBudget(edited);
    const costRow = synced.parentNotice.summaryItems.find((r) =>
      r.label.includes("예상 경비")
    );
    expect(costRow?.value).toContain("24,200원");
    expect(synced.parentNotice.mobileAlertText).toContain("24,200원");
  });

  it("skips sync when autoSyncNoticeBudget is explicitly false", () => {
    const plan = {
      ...createSampleFieldTripPlan(),
      autoSyncNoticeBudget: false,
    };
    const edited = {
      ...plan,
      budgetItems: plan.budgetItems.map((i) =>
        i.id === "budget-student-ticket" ? { ...i, unitPrice: 5000 } : i
      ),
    };
    const result = syncParentNoticeBudget(edited);
    expect(result.parentNotice.mobileAlertText).toContain("23,200원");
  });
});
