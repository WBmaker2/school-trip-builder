import { FileSpreadsheet, Plus, Trash2 } from "lucide-react";
import { useBudgetEditor } from "../../hooks/useBudgetEditor";
import {
  calculateItemSubtotal,
  formatKrw,
} from "../../services/budgetCalculator";
import type { BudgetCategory, FieldTripPlan } from "../../types/fieldTrip";

interface BudgetTableTabProps {
  plan: FieldTripPlan;
  onChangePlan: (updater: (prev: FieldTripPlan) => FieldTripPlan) => void;
}

const BUDGET_CATEGORIES: BudgetCategory[] = [
  "교통비",
  "입장·체험비",
  "식비",
  "보험·안전",
  "기타",
];

export function BudgetTableTab({ plan, onChangePlan }: BudgetTableTabProps) {
  const {
    summary,
    updateItem,
    addItem,
    removeItem,
    toggleRoundUpTo100,
    downloadCsv,
  } = useBudgetEditor(plan, onChangePlan);

  if (!summary) return null;

  return (
    <div className="a4-document-sheet mx-auto max-w-[920px] space-y-6 p-6 sm:p-9">
      {/* Header & actions */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1E3A8A] pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-950">
            현장체험학습 소요 예산 산출표
          </h2>
          <p className="mt-1 text-xs tabular-nums text-slate-600">
            학생 {plan.meta.studentCount}명 · 인솔교사 {plan.meta.teacherCount}명 · 권장 전세버스{" "}
            {summary.recommendedBusCount}대 (모든 합계는 결정론적 수식으로 실시간 계산)
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={plan.roundUpTo100}
              onChange={toggleRoundUpTo100}
              className="h-3.5 w-3.5 rounded accent-[#1E3A8A]"
            />
            100원 단위 절상
          </label>

          <button
            type="button"
            onClick={downloadCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
            예산 CSV 다운로드
          </button>
        </div>
      </header>

      {/* Summary Bar */}
      <section
        aria-label="예산 요약"
        className="grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3.5">
          <p className="text-[11px] font-semibold text-slate-500">총 소요 예산</p>
          <p
            data-testid="budget-total"
            className="mt-1 text-base font-bold tabular-nums text-slate-950 sm:text-lg"
          >
            {formatKrw(summary.totalBudget)}
          </p>
        </div>
        <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/60 p-3.5">
          <p className="text-[11px] font-semibold text-emerald-800">학교 지원금 합계</p>
          <p
            data-testid="budget-school-support"
            className="mt-1 text-base font-bold tabular-nums text-emerald-900 sm:text-lg"
          >
            {formatKrw(summary.schoolSupport)}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3.5">
          <p className="text-[11px] font-semibold text-slate-500">수익자 부담 총액</p>
          <p
            data-testid="budget-parent-total"
            className="mt-1 text-base font-bold tabular-nums text-slate-900 sm:text-lg"
          >
            {formatKrw(summary.parentTotalBurden)}
          </p>
        </div>
        <div className="rounded-lg border border-[#1D4ED8]/30 bg-blue-50/70 p-3.5">
          <p className="text-[11px] font-semibold text-[#1E3A8A]">
            학생 1인당 수익자부담경비
          </p>
          <p
            data-testid="budget-per-student"
            className="mt-1 text-base font-extrabold tabular-nums text-[#1E3A8A] sm:text-lg"
          >
            {formatKrw(summary.perStudentCost)}
          </p>
          {plan.roundUpTo100 && summary.perStudentRaw !== summary.perStudentCost && (
            <p className="mt-0.5 text-[10px] tabular-nums text-blue-800/75">
              절상 전 {formatKrw(summary.perStudentRaw)}
            </p>
          )}
        </div>
      </section>

      {/* Editable Budget Table */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h3 id="budget-table-heading" className="text-sm font-bold text-[#1E3A8A]">
            세부 산출 내역 (단가·수량·재원 수정 즉시 반영)
          </h3>
          <button
            type="button"
            onClick={() => addItem("기타")}
            className="no-print inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            항목 추가
          </button>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="budget-table-heading"
          className="table-scroll-region rounded-md border border-slate-300"
        >
          <table className="w-full min-w-[820px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-300 bg-slate-100 text-slate-800">
                <th scope="col" className="w-24 border-r border-slate-300 px-2 py-2.5 text-center font-bold">
                  구분
                </th>
                <th scope="col" className="min-w-[190px] border-r border-slate-300 px-2.5 py-2.5 text-center font-bold">
                  항목명
                </th>
                <th scope="col" className="w-24 border-r border-slate-300 px-2 py-2.5 text-right font-bold">
                  단가 (원)
                </th>
                <th scope="col" className="w-18 border-r border-slate-300 px-2 py-2.5 text-right font-bold">
                  수량
                </th>
                <th scope="col" className="w-13 border-r border-slate-300 px-1.5 py-2.5 text-center font-bold">
                  단위
                </th>
                <th scope="col" className="w-24 border-r border-slate-300 px-2.5 py-2.5 text-right font-bold">
                  소계 (원)
                </th>
                <th scope="col" className="w-18 border-r border-slate-300 px-2 py-2.5 text-center font-bold">
                  학교지원
                </th>
                <th scope="col" className="min-w-[160px] px-2.5 py-2.5 text-center font-bold">
                  산출근거·비고
                </th>
                <th scope="col" className="no-print w-9 px-1 py-2.5">
                  <span className="sr-only">삭제</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {plan.budgetItems.map((item) => {
                const subtotal = calculateItemSubtotal(item);
                return (
                  <tr
                    key={item.id}
                    className={`border-b border-slate-200 ${
                      item.isSchoolFunded ? "bg-emerald-50/35" : "bg-white"
                    }`}
                  >
                    <td className="border-r border-slate-200 p-1.5">
                      <select
                        aria-label="예산 구분"
                        value={item.category}
                        onChange={(e) =>
                          updateItem(item.id, {
                            category: e.target.value as BudgetCategory,
                          })
                        }
                        className="inline-edit-field w-full rounded px-1 py-1 text-xs text-slate-800"
                      >
                        {BUDGET_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="border-r border-slate-200 p-1.5">
                      <input
                        type="text"
                        aria-label="항목명"
                        value={item.itemName}
                        onChange={(e) =>
                          updateItem(item.id, { itemName: e.target.value })
                        }
                        className="inline-edit-field w-full rounded px-1.5 py-1 font-medium text-slate-900"
                      />
                    </td>
                    <td className="border-r border-slate-200 p-1.5">
                      <input
                        type="number"
                        min={0}
                        step={100}
                        aria-label={`${item.itemName} 단가`}
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateItem(item.id, {
                            unitPrice: Math.max(0, parseInt(e.target.value, 10) || 0),
                          })
                        }
                        className="inline-edit-field w-full rounded px-1.5 py-1 text-right tabular-nums text-slate-900"
                      />
                    </td>
                    <td className="border-r border-slate-200 p-1.5">
                      <input
                        type="number"
                        min={0}
                        aria-label={`${item.itemName} 수량`}
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(item.id, {
                            quantity: Math.max(0, parseInt(e.target.value, 10) || 0),
                          })
                        }
                        className="inline-edit-field w-full rounded px-1.5 py-1 text-right tabular-nums text-slate-900"
                      />
                    </td>
                    <td className="border-r border-slate-200 p-1.5">
                      <input
                        type="text"
                        aria-label="단위"
                        value={item.unit}
                        onChange={(e) => updateItem(item.id, { unit: e.target.value })}
                        className="inline-edit-field w-full rounded px-1 py-1 text-center text-slate-700"
                      />
                    </td>
                    <td className="border-r border-slate-200 px-2.5 py-2 text-right font-semibold tabular-nums text-slate-900">
                      {subtotal.toLocaleString("ko-KR")}
                    </td>
                    <td className="border-r border-slate-200 p-1.5 text-center">
                      <label className="inline-flex cursor-pointer items-center justify-center gap-1">
                        <input
                          type="checkbox"
                          aria-label={`${item.itemName} 학교지원금 여부`}
                          checked={item.isSchoolFunded}
                          onChange={(e) =>
                            updateItem(item.id, { isSchoolFunded: e.target.checked })
                          }
                          className="h-4 w-4 rounded accent-emerald-700"
                        />
                        <span className="sr-only">학교지원</span>
                      </label>
                    </td>
                    <td className="p-1.5">
                      <input
                        type="text"
                        aria-label="비고"
                        value={item.note}
                        onChange={(e) => updateItem(item.id, { note: e.target.value })}
                        className="inline-edit-field w-full rounded px-1.5 py-1 text-slate-600"
                      />
                    </td>
                    <td className="no-print p-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`${item.itemName} 삭제`}
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-300 bg-blue-50/70 font-bold text-slate-900">
                <td colSpan={5} className="border-r border-slate-300 px-3 py-2.5 text-center">
                  합계 (총 소요 예산)
                </td>
                <td className="border-r border-slate-300 px-2.5 py-2.5 text-right tabular-nums text-[#1E3A8A]">
                  {summary.totalBudget.toLocaleString("ko-KR")}
                </td>
                <td colSpan={3} className="px-3 py-2.5 text-xs font-semibold text-slate-700">
                  학교지원 {formatKrw(summary.schoolSupport)} · 학생 1인당{" "}
                  <span className="text-[#1E3A8A]">{formatKrw(summary.perStudentCost)}</span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
