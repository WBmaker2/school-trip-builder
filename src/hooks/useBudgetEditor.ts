import { useCallback, useMemo } from "react";
import {
  calculateBudgetSummary,
  calculateItemSubtotal,
  exportBudgetToCsv,
} from "../services/budgetCalculator";
import { sanitizeFilenameSegment } from "../services/hwpx/xmlEscape";
import { syncParentNoticeBudget } from "../services/noticeBudgetSync";
import {
  calculateSettlementSummary,
  exportSettlementToCsv,
} from "../services/settlementCalculator";
import type { BudgetCategory, BudgetItem, FieldTripPlan } from "../types/fieldTrip";

export function useBudgetEditor(
  plan: FieldTripPlan | null,
  onChangePlan: (updater: (prev: FieldTripPlan) => FieldTripPlan) => void
) {
  const summary = useMemo(() => {
    if (!plan) return null;
    return calculateBudgetSummary(
      plan.budgetItems,
      plan.meta.studentCount,
      plan.meta.teacherCount,
      plan.roundUpTo100
    );
  }, [plan]);

  const settlementSummary = useMemo(() => {
    if (!plan) return null;
    return calculateSettlementSummary(
      plan.budgetItems,
      plan.meta.studentCount,
      plan.meta.teacherCount,
      plan.roundUpTo100
    );
  }, [plan]);

  const updateItem = useCallback(
    (id: string, patch: Partial<BudgetItem>) => {
      onChangePlan((prev) =>
        syncParentNoticeBudget({
          ...prev,
          updatedAt: new Date().toISOString(),
          budgetItems: prev.budgetItems.map((item) =>
            item.id === id ? { ...item, ...patch } : item
          ),
        })
      );
    },
    [onChangePlan]
  );

  const addItem = useCallback(
    (category: BudgetCategory = "기타") => {
      const newItem: BudgetItem = {
        id: `budget-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        category,
        itemName: "추가 경비 항목",
        unitPrice: 0,
        quantity: 1,
        unit: "식",
        note: "",
        isSchoolFunded: false,
      };
      onChangePlan((prev) =>
        syncParentNoticeBudget({
          ...prev,
          updatedAt: new Date().toISOString(),
          budgetItems: [...prev.budgetItems, newItem],
        })
      );
    },
    [onChangePlan]
  );

  const removeItem = useCallback(
    (id: string) => {
      onChangePlan((prev) =>
        syncParentNoticeBudget({
          ...prev,
          updatedAt: new Date().toISOString(),
          budgetItems: prev.budgetItems.filter((item) => item.id !== id),
        })
      );
    },
    [onChangePlan]
  );

  const toggleRoundUpTo100 = useCallback(() => {
    onChangePlan((prev) =>
      syncParentNoticeBudget({
        ...prev,
        updatedAt: new Date().toISOString(),
        roundUpTo100: !prev.roundUpTo100,
      })
    );
  }, [onChangePlan]);

  const copyPlannedToActual = useCallback(() => {
    onChangePlan((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      budgetItems: prev.budgetItems.map((item) => ({
        ...item,
        actualAmount: calculateItemSubtotal(item),
      })),
    }));
  }, [onChangePlan]);

  const downloadCsv = useCallback(() => {
    if (!plan || !summary) return;
    const csv = exportBudgetToCsv(plan.budgetItems, summary, {
      placeName: plan.meta.placeName,
      tripDate: plan.meta.tripDate,
      studentCount: plan.meta.studentCount,
      teacherCount: plan.meta.teacherCount,
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const filename = `현장체험학습_예산산출표_${sanitizeFilenameSegment(plan.meta.placeName)}.csv`;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [plan, summary]);

  const downloadSettlementCsv = useCallback(() => {
    if (!plan || !settlementSummary) return;
    const csv = exportSettlementToCsv(plan.budgetItems, settlementSummary, {
      placeName: plan.meta.placeName,
      tripDate: plan.meta.tripDate,
      studentCount: plan.meta.studentCount,
    });
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const filename = `현장체험학습_정산내역_${sanitizeFilenameSegment(plan.meta.placeName)}.csv`;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [plan, settlementSummary]);

  return {
    summary,
    settlementSummary,
    updateItem,
    addItem,
    removeItem,
    toggleRoundUpTo100,
    copyPlannedToActual,
    downloadCsv,
    downloadSettlementCsv,
  };
}
