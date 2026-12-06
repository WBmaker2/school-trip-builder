import { useState } from "react";
import { Check, Copy, RefreshCw, Scissors, Smartphone } from "lucide-react";
import { calculateBudgetSummary, formatKrw } from "../../services/budgetCalculator";
import { syncParentNoticeBudget } from "../../services/noticeBudgetSync";
import type { FieldTripPlan } from "../../types/fieldTrip";

interface ParentNoticeTabProps {
  plan: FieldTripPlan;
  onChangePlan: (updater: (prev: FieldTripPlan) => FieldTripPlan) => void;
  onToast: (message: string) => void;
}

export function ParentNoticeTab({
  plan,
  onChangePlan,
  onToast,
}: ParentNoticeTabProps) {
  const [copiedMobile, setCopiedMobile] = useState(false);

  const summary = calculateBudgetSummary(
    plan.budgetItems,
    plan.meta.studentCount,
    plan.meta.teacherCount,
    plan.roundUpTo100
  );

  const schoolLabel = plan.meta.schoolName || "○○학교";

  const updateNotice = (patch: Partial<FieldTripPlan["parentNotice"]>) => {
    onChangePlan((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      parentNotice: { ...prev.parentNotice, ...patch },
    }));
  };

  const handleCopyMobile = async () => {
    try {
      await navigator.clipboard.writeText(plan.parentNotice.mobileAlertText);
      setCopiedMobile(true);
      onToast("e알리미·하이클래스용 알림장 문구를 복사했습니다.");
      setTimeout(() => setCopiedMobile(false), 2000);
    } catch {
      onToast("클립보드 복사에 실패했습니다.");
    }
  };

  const autoSync = plan.autoSyncNoticeBudget !== false;

  const handleToggleAutoSync = () => {
    onChangePlan((prev) => {
      const nextAuto = prev.autoSyncNoticeBudget === false;
      const updated: FieldTripPlan = {
        ...prev,
        updatedAt: new Date().toISOString(),
        autoSyncNoticeBudget: nextAuto,
      };
      return nextAuto ? syncParentNoticeBudget(updated) : updated;
    });
  };

  return (
    <div className="mx-auto max-w-[920px] space-y-6">
      {/* Sync toggle banner */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200/80 bg-blue-50/60 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 text-blue-950">
          <RefreshCw className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
          <span>
            예산표(탭 3)에서 금액을 수정하면 가정통신문과 모바일 알림장의 예상 경비가 자동으로 맞춰집니다.
          </span>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#1E3A8A]">
          <input
            type="checkbox"
            checked={autoSync}
            onChange={handleToggleAutoSync}
            className="h-3.5 w-3.5 rounded accent-[#1E3A8A]"
          />
          예산표 금액 자동 연동
        </label>
      </div>

      {/* Section 1: A4 Parent Notice + Detachable Consent Form */}
      <article className="a4-document-sheet p-6 sm:p-9">
        <header className="border-b-2 border-[#1E3A8A] pb-4 text-center">
          <p className="text-xs font-bold tracking-widest text-[#1E3A8A]">
            {schoolLabel} 가정통신문
          </p>
          <input
            type="text"
            aria-label="가정통신문 제목"
            value={plan.parentNotice.headline}
            onChange={(e) => updateNotice({ headline: e.target.value })}
            className="inline-edit-field mt-1.5 w-full rounded px-2 py-1 text-center text-lg font-bold text-slate-950 sm:text-xl"
          />
        </header>

        {/* Greeting */}
        <div className="mt-5">
          <textarea
            aria-label="학부모 인사말"
            rows={4}
            value={plan.parentNotice.greeting}
            onChange={(e) => updateNotice({ greeting: e.target.value })}
            className="inline-edit-field w-full rounded px-2 py-1.5 text-sm leading-7 text-slate-800"
          />
        </div>

        {/* Summary Table */}
        <section className="mt-5">
          <h3 className="text-sm font-bold text-[#1E3A8A]">1. 현장체험학습 운영 개요</h3>
          <div className="mt-2 overflow-hidden rounded-md border border-slate-300">
            <table className="w-full border-collapse text-xs">
              <tbody>
                {plan.parentNotice.summaryItems.map((row, idx) => (
                  <tr key={idx} className="border-b border-slate-200">
                    <th
                      scope="row"
                      className="w-28 border-r border-slate-200 bg-slate-100 px-3 py-2 text-center font-bold text-slate-700 sm:w-32"
                    >
                      {row.label}
                    </th>
                    <td className="px-3 py-2 text-slate-900">
                      <input
                        type="text"
                        aria-label={`${row.label} 내용`}
                        value={row.value}
                        onChange={(e) => {
                          const next = [...plan.parentNotice.summaryItems];
                          next[idx] = { ...next[idx], value: e.target.value };
                          updateNotice({ summaryItems: next });
                        }}
                        className="inline-edit-field w-full rounded px-1 py-0.5 text-xs text-slate-900"
                      />
                    </td>
                  </tr>
                ))}
                <tr className="bg-blue-50/70">
                  <th
                    scope="row"
                    className="border-r border-slate-200 px-3 py-2 text-center font-bold text-[#1E3A8A]"
                  >
                    실시간 산출 경비
                  </th>
                  <td className="px-3 py-2 font-semibold tabular-nums text-[#1E3A8A]">
                    학생 1인당 {formatKrw(summary.perStudentCost)} (총 예산{" "}
                    {formatKrw(summary.totalBudget)} 중 학교지원금{" "}
                    {formatKrw(summary.schoolSupport)} 제외)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Preparation items */}
        <section className="mt-5">
          <h3 className="text-sm font-bold text-[#1E3A8A]">2. 준비물 및 복장 안내</h3>
          <ul className="mt-2 space-y-1 pl-2 text-sm text-slate-800">
            {plan.parentNotice.preparationItems.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1 text-xs text-slate-400">○</span>
                <input
                  type="text"
                  aria-label={`준비물 ${idx + 1}`}
                  value={item}
                  onChange={(e) => {
                    const next = [...plan.parentNotice.preparationItems];
                    next[idx] = e.target.value;
                    updateNotice({ preparationItems: next });
                  }}
                  className="inline-edit-field flex-1 rounded px-1.5 py-0.5 text-sm text-slate-800"
                />
              </li>
            ))}
          </ul>
        </section>

        {/* Safety notice */}
        <section className="mt-5">
          <h3 className="text-sm font-bold text-[#1E3A8A]">3. 안전 및 건강 관리 안내</h3>
          <textarea
            aria-label="학부모 안전 안내"
            rows={3}
            value={plan.parentNotice.safetyNotice}
            onChange={(e) => updateNotice({ safetyNotice: e.target.value })}
            className="inline-edit-field mt-1.5 w-full rounded px-2 py-1 text-sm leading-relaxed text-slate-800"
          />
        </section>

        {/* Date & Principal sign-off */}
        <div className="mt-6 text-right text-xs tabular-nums text-slate-600">
          {plan.meta.tripDate.replace(/-/g, ". ")}.
        </div>
        <div className="mt-2 text-center text-base font-bold tracking-widest text-slate-950">
          {schoolLabel}장
        </div>

        {/* Cut line */}
        <div className="my-7 flex items-center gap-3 text-slate-400">
          <Scissors className="h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="flex-1 border-t border-dashed border-slate-400" />
          <span className="text-xs font-semibold tracking-[0.35em] text-slate-500">
            절 취 선
          </span>
          <div className="flex-1 border-t border-dashed border-slate-400" />
        </div>

        {/* Detachable Consent Form */}
        <section aria-label="현장체험학습 참가 동의서">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-950">
              {plan.meta.grade} 현장체험학습({plan.meta.placeName}) 참가 동의서
            </h3>
            <div className="flex items-center gap-1.5 text-xs text-slate-600">
              <span>제출 기한:</span>
              <input
                type="text"
                aria-label="동의서 제출 기한"
                value={plan.parentNotice.consentDeadline}
                onChange={(e) => updateNotice({ consentDeadline: e.target.value })}
                className="inline-edit-field rounded px-1.5 py-0.5 font-semibold text-slate-800"
              />
            </div>
          </div>

          <div className="mt-3 overflow-hidden rounded-md border border-slate-400">
            <table className="w-full border-collapse text-xs">
              <tbody>
                <tr className="border-b border-slate-300">
                  <th className="w-28 border-r border-slate-300 bg-slate-100 px-3 py-2.5 text-center font-bold text-slate-700">
                    학년 / 반 / 번호
                  </th>
                  <td className="border-r border-slate-300 px-3 py-2.5 text-slate-800">
                    {plan.meta.grade} &nbsp;&nbsp;&nbsp;&nbsp;반 &nbsp;&nbsp;&nbsp;&nbsp;번
                  </td>
                  <th className="w-24 border-r border-slate-300 bg-slate-100 px-3 py-2.5 text-center font-bold text-slate-700">
                    학생 성명
                  </th>
                  <td className="px-3 py-2.5 text-slate-400">(기재)</td>
                </tr>
                <tr className="border-b border-slate-300">
                  <th className="border-r border-slate-300 bg-slate-100 px-3 py-2.5 text-center font-bold text-slate-700">
                    참가 여부
                  </th>
                  <td colSpan={3} className="px-3 py-2.5 text-slate-800">
                    [ &nbsp;&nbsp; ] 참가함 &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; [ &nbsp;&nbsp; ] 불참함 (사유: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;)
                  </td>
                </tr>
                <tr className="border-b border-slate-300">
                  <th className="border-r border-slate-300 bg-slate-100 px-3 py-3 text-center font-bold text-slate-700">
                    건강·알레르기
                    <br />
                    특이사항
                  </th>
                  <td colSpan={3} className="px-3 py-3 align-top text-slate-600">
                    멀미 / 식품 알레르기 / 복용약 등 담임교사가 알아야 할 사항 기재:
                    <div className="h-6" />
                  </td>
                </tr>
                <tr>
                  <th className="border-r border-slate-300 bg-slate-100 px-3 py-2.5 text-center font-bold text-slate-700">
                    보호자 서명
                  </th>
                  <td className="border-r border-slate-300 px-3 py-2.5 text-slate-800">
                    성명: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; (서명 또는 인)
                  </td>
                  <th className="border-r border-slate-300 bg-slate-100 px-3 py-2.5 text-center font-bold text-slate-700">
                    비상 연락처
                  </th>
                  <td className="px-3 py-2.5 tabular-nums text-slate-700">
                    010 - &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; - &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-center text-xs text-slate-800">
            위 학생의 {plan.meta.placeName} 현장체험학습 참가 및 안전 지도 사항에 동의합니다.
          </p>
          <p className="mt-2 text-right text-xs font-bold text-slate-900">
            {schoolLabel}장 귀하
          </p>
        </section>
      </article>

      {/* Section 2: Mobile Alert Copy Box (e알리미 / 하이클래스) */}
      <section className="no-print rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[#1E3A8A]" aria-hidden="true" />
            <h3 className="text-sm font-bold text-slate-900">
              e알리미 · 하이클래스용 모바일 알림장
            </h3>
          </div>
          <button
            type="button"
            onClick={handleCopyMobile}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
          >
            {copiedMobile ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copiedMobile ? "복사 완료" : "알림장 원클릭 복사"}</span>
          </button>
        </div>
        <textarea
          aria-label="모바일 알림장 문구"
          rows={7}
          value={plan.parentNotice.mobileAlertText}
          onChange={(e) => updateNotice({ mobileAlertText: e.target.value })}
          className="mt-3 w-full rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-800 focus:border-[#1D4ED8] focus:bg-white focus:outline-none"
        />
      </section>
    </div>
  );
}
