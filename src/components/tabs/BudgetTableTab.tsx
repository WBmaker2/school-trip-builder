import { useState } from "react";
import {
  Calculator,
  Check,
  Copy,
  CopyCheck,
  Download,
  FileSpreadsheet,
  Landmark,
  Plus,
  Trash2,
} from "lucide-react";
import { useBudgetEditor } from "../../hooks/useBudgetEditor";
import {
  calculateItemSubtotal,
  formatKrw,
} from "../../services/budgetCalculator";
import { buildEdufineCopyText } from "../../services/hwpx/builders/edufineBudgetSectionXml";
import { downloadHwpxFile } from "../../services/hwpx/hwpxBuilder";
import { getItemActualAmount } from "../../services/settlementCalculator";
import type { BudgetCategory, FieldTripPlan } from "../../types/fieldTrip";

interface BudgetTableTabProps {
  plan: FieldTripPlan;
  onChangePlan: (updater: (prev: FieldTripPlan) => FieldTripPlan) => void;
  onToast: (message: string) => void;
}

const BUDGET_CATEGORIES: BudgetCategory[] = [
  "교통비",
  "입장·체험비",
  "식비",
  "숙박비",
  "보험·안전",
  "기타",
];

export function BudgetTableTab({
  plan,
  onChangePlan,
  onToast,
}: BudgetTableTabProps) {
  const [mode, setMode] = useState<"budget" | "settlement">("budget");
  const [copiedEdufine, setCopiedEdufine] = useState(false);

  const {
    summary,
    settlementSummary,
    updateItem,
    addItem,
    removeItem,
    toggleRoundUpTo100,
    copyPlannedToActual,
    downloadCsv,
    downloadSettlementCsv,
  } = useBudgetEditor(plan, onChangePlan);

  if (!summary || !settlementSummary) return null;

  const handleDownloadSettlementHwpx = async () => {
    const filename = await downloadHwpxFile(plan, "settlement");
    onToast(`결과보고서·정산서(${filename}) 다운로드를 시작했습니다.`);
  };

  const handleDownloadCouncilAgenda = async () => {
    const filename = await downloadHwpxFile(plan, "council_agenda");
    onToast(`학교운영위원회 심의 안건서(${filename}) 다운로드를 시작했습니다.`);
  };

  const handleDownloadEdufineBudget = async () => {
    const filename = await downloadHwpxFile(plan, "edufine_budget");
    onToast(`K-에듀파인 산출기초서(${filename}) 다운로드를 시작했습니다.`);
  };

  const handleCopyEdufineText = async () => {
    const text = buildEdufineCopyText(plan);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedEdufine(true);
      onToast("K-에듀파인 지출 품의서 붙여넣기용 텍스트를 복사했습니다.");
      setTimeout(() => setCopiedEdufine(false), 2000);
    } catch {
      onToast("클립보드 복사에 실패했습니다. 브라우저 권한을 확인해 주세요.");
    }
  };

  return (
    <div className="a4-document-sheet mx-auto max-w-[920px] space-y-6 p-6 sm:p-9">
      {/* Header & Mode Switch */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1E3A8A] pb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-950">
            {mode === "budget"
              ? "현장체험학습 소요 예산 산출표"
              : "현장체험학습 사후 집행 정산표"}
          </h2>
          <p className="mt-1 text-xs tabular-nums text-slate-600">
            학생 {plan.meta.studentCount}명 · 인솔교사 {plan.meta.teacherCount}명 · 권장 전세버스{" "}
            {summary.recommendedBusCount}대 (결정론적 수식으로 1원 오차 없이 실시간 계산)
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          {/* Sub-mode switcher */}
          <div
            role="group"
            aria-label="예산 및 정산 모드 전환"
            className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-semibold"
          >
            <button
              type="button"
              onClick={() => setMode("budget")}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                mode === "budget"
                  ? "bg-white text-[#1E3A8A] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              예산 산출표
            </button>
            <button
              type="button"
              onClick={() => setMode("settlement")}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                mode === "settlement"
                  ? "bg-white text-[#1E3A8A] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              사후 정산 입력
            </button>
          </div>

          {mode === "budget" ? (
            <>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={plan.roundUpTo100}
                  onChange={toggleRoundUpTo100}
                  className="h-3.5 w-3.5 rounded accent-[#1E3A8A]"
                />
                100원 절상
              </label>
              <button
                type="button"
                onClick={downloadCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                예산 CSV 다운로드
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleDownloadSettlementHwpx}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                정산서 .hwpx
              </button>
              <button
                type="button"
                onClick={downloadSettlementCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                정산 CSV
              </button>
            </>
          )}
        </div>
      </header>

      {mode === "budget" ? (
        <>
          {/* Budget Summary Cards */}
          <section aria-label="예산 요약" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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

          {/* Quick School Council & K-Edufine Export Bar */}
          <section
            aria-label="학운위 및 K-에듀파인 행정 서식 출력"
            className="no-print flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200/80 bg-blue-50/45 px-3.5 py-2.5"
          >
            <p className="text-xs font-semibold text-slate-700">
              학교운영위원회 · K-에듀파인 행정 연계
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="download-council-agenda-btn"
                onClick={handleDownloadCouncilAgenda}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
              >
                <Landmark className="h-3.5 w-3.5" aria-hidden="true" />
                학운위 안건서 .hwpx
              </button>
              <button
                type="button"
                data-testid="download-edufine-budget-btn"
                onClick={handleDownloadEdufineBudget}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-900 transition-colors hover:bg-sky-100"
              >
                <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                에듀파인 기초서 .hwpx
              </button>
              <button
                type="button"
                data-testid="copy-edufine-text-btn"
                onClick={handleCopyEdufineText}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                {copiedEdufine ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
                )}
                {copiedEdufine ? "품의 텍스트 복사됨" : "에듀파인 품의 복사"}
              </button>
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
        </>
      ) : (
        <>
          {/* Settlement Summary Cards */}
          <section aria-label="정산 요약" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3.5">
              <p className="text-[11px] font-semibold text-slate-500">예산 총액</p>
              <p className="mt-1 text-base font-bold tabular-nums text-slate-900 sm:text-lg">
                {formatKrw(settlementSummary.plannedTotal)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3.5">
              <p className="text-[11px] font-semibold text-slate-500">실집행 총액</p>
              <p
                data-testid="settlement-actual-total"
                className="mt-1 text-base font-bold tabular-nums text-slate-950 sm:text-lg"
              >
                {formatKrw(settlementSummary.actualTotal)}
              </p>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3.5">
              <p className="text-[11px] font-semibold text-emerald-800">수익자 정산 잔액</p>
              <p
                data-testid="settlement-parent-balance"
                className="mt-1 text-base font-bold tabular-nums text-emerald-900 sm:text-lg"
              >
                {formatKrw(settlementSummary.parentBalance)}
              </p>
            </div>
            <div className="rounded-lg border border-[#1D4ED8]/30 bg-blue-50/70 p-3.5">
              <p className="text-[11px] font-semibold text-[#1E3A8A]">
                학생 1인당 환불(정산)액
              </p>
              <p
                data-testid="settlement-per-student-refund"
                className="mt-1 text-base font-extrabold tabular-nums text-[#1E3A8A] sm:text-lg"
              >
                {settlementSummary.perStudentRefund >= 0
                  ? `${formatKrw(settlementSummary.perStudentRefund)} 환불`
                  : `${formatKrw(Math.abs(settlementSummary.perStudentRefund))} 부족`}
              </p>
              <p className="mt-0.5 text-[10px] tabular-nums text-blue-800/75">
                1인 징수 {formatKrw(settlementSummary.perStudentCollected)} 기준
              </p>
            </div>
          </section>

          {/* Settlement Table */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 id="settlement-table-heading" className="text-sm font-bold text-[#1E3A8A]">
                항목별 실집행액 입력 (영수증 금액 기입 시 잔액·환불액 자동 계산)
              </h3>
              <button
                type="button"
                onClick={copyPlannedToActual}
                className="no-print inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <CopyCheck className="h-3.5 w-3.5" />
                예산액 일괄 복사
              </button>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-labelledby="settlement-table-heading"
              className="table-scroll-region rounded-md border border-slate-300"
            >
              <table className="w-full min-w-[760px] border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-300 bg-slate-100 text-slate-800">
                    <th scope="col" className="w-24 border-r border-slate-300 px-2 py-2.5 text-center font-bold">
                      구분
                    </th>
                    <th scope="col" className="min-w-[180px] border-r border-slate-300 px-2.5 py-2.5 text-center font-bold">
                      항목명
                    </th>
                    <th scope="col" className="w-20 border-r border-slate-300 px-2 py-2.5 text-center font-bold">
                      재원
                    </th>
                    <th scope="col" className="w-28 border-r border-slate-300 px-2.5 py-2.5 text-right font-bold">
                      예산액 (원)
                    </th>
                    <th scope="col" className="w-32 border-r border-slate-300 px-2.5 py-2.5 text-right font-bold">
                      실집행액 (원)
                    </th>
                    <th scope="col" className="w-28 border-r border-slate-300 px-2.5 py-2.5 text-right font-bold">
                      잔액 (원)
                    </th>
                    <th scope="col" className="min-w-[150px] px-2.5 py-2.5 text-center font-bold">
                      정산 사유·비고
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {plan.budgetItems.map((item) => {
                    const planned = calculateItemSubtotal(item);
                    const actual = getItemActualAmount(item);
                    const balance = planned - actual;
                    return (
                      <tr key={item.id} className="border-b border-slate-200 bg-white">
                        <td className="border-r border-slate-200 px-2 py-2 text-center text-slate-600">
                          {item.category}
                        </td>
                        <td className="border-r border-slate-200 px-2.5 py-2 font-medium text-slate-900">
                          {item.itemName}
                        </td>
                        <td className="border-r border-slate-200 px-2 py-2 text-center">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              item.isSchoolFunded
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-blue-100 text-[#1E3A8A]"
                            }`}
                          >
                            {item.isSchoolFunded ? "학교지원" : "수익자"}
                          </span>
                        </td>
                        <td className="border-r border-slate-200 px-2.5 py-2 text-right tabular-nums text-slate-700">
                          {planned.toLocaleString("ko-KR")}
                        </td>
                        <td className="border-r border-slate-200 p-1.5">
                          <input
                            type="number"
                            min={0}
                            step={100}
                            aria-label={`${item.itemName} 실집행액`}
                            value={actual}
                            onChange={(e) =>
                              updateItem(item.id, {
                                actualAmount: Math.max(0, parseInt(e.target.value, 10) || 0),
                              })
                            }
                            className="inline-edit-field w-full rounded border border-slate-200 bg-blue-50/30 px-2 py-1 text-right font-semibold tabular-nums text-slate-950"
                          />
                        </td>
                        <td
                          className={`border-r border-slate-200 px-2.5 py-2 text-right font-semibold tabular-nums ${
                            balance < 0 ? "text-red-700" : "text-emerald-700"
                          }`}
                        >
                          {balance.toLocaleString("ko-KR")}
                        </td>
                        <td className="p-1.5">
                          <input
                            type="text"
                            aria-label={`${item.itemName} 정산 비고`}
                            value={item.settlementNote ?? ""}
                            placeholder="예: 결석 2명 입장료 미집행"
                            onChange={(e) =>
                              updateItem(item.id, { settlementNote: e.target.value })
                            }
                            className="inline-edit-field w-full rounded px-1.5 py-1 text-slate-600"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
