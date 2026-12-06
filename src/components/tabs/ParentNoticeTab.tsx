import { useState } from "react";
import {
  Check,
  Copy,
  Download,
  Globe,
  Loader2,
  RefreshCw,
  Scissors,
  Smartphone,
} from "lucide-react";
import { calculateBudgetSummary, formatKrw } from "../../services/budgetCalculator";
import { downloadHwpxFile } from "../../services/hwpx/hwpxBuilder";
import { syncParentNoticeBudget } from "../../services/noticeBudgetSync";
import {
  createSampleEnglishTranslation,
  NOTICE_LANGUAGES,
  translateParentNotice,
} from "../../services/noticeTranslator";
import type {
  FieldTripPlan,
  NoticeLanguage,
  TranslatedParentNotice,
} from "../../types/fieldTrip";

interface ParentNoticeTabProps {
  plan: FieldTripPlan;
  apiKey: string;
  onChangePlan: (updater: (prev: FieldTripPlan) => FieldTripPlan) => void;
  onOpenApiKeyModal: () => void;
  onToast: (message: string) => void;
}

export function ParentNoticeTab({
  plan,
  apiKey,
  onChangePlan,
  onOpenApiKeyModal,
  onToast,
}: ParentNoticeTabProps) {
  const [copiedMobile, setCopiedMobile] = useState(false);
  const [selectedLang, setSelectedLang] = useState<NoticeLanguage | "ko">("ko");
  const [translating, setTranslating] = useState(false);

  const summary = calculateBudgetSummary(
    plan.budgetItems,
    plan.meta.studentCount,
    plan.meta.teacherCount,
    plan.roundUpTo100
  );

  const schoolLabel = plan.meta.schoolName || "○○학교";
  const autoSync = plan.autoSyncNoticeBudget !== false;

  const activeTranslation: TranslatedParentNotice | null =
    selectedLang === "ko"
      ? null
      : plan.translatedNotices?.[selectedLang] ??
        (selectedLang === "en" ? createSampleEnglishTranslation(plan) : null);

  const updateNotice = (patch: Partial<FieldTripPlan["parentNotice"]>) => {
    onChangePlan((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      parentNotice: { ...prev.parentNotice, ...patch },
    }));
  };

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

  const handleTranslate = async (lang: NoticeLanguage) => {
    if (!apiKey.trim()) {
      if (lang === "en") {
        const preview = createSampleEnglishTranslation(plan);
        onChangePlan((prev) => ({
          ...prev,
          updatedAt: new Date().toISOString(),
          translatedNotices: {
            ...(prev.translatedNotices ?? {}),
            en: preview,
          },
        }));
        setSelectedLang("en");
        onToast("영문 기본 병기 미리보기를 적용했습니다. (API 키 설정 시 4개 언어 AI 정밀 번역 지원)");
        return;
      }
      onToast("중국어·베트남어·일본어 AI 번역을 위해 먼저 Gemini API 키를 설정해 주세요.");
      onOpenApiKeyModal();
      return;
    }

    setTranslating(true);
    try {
      const translated = await translateParentNotice(apiKey, plan, lang);
      onChangePlan((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        translatedNotices: {
          ...(prev.translatedNotices ?? {}),
          [lang]: translated,
        },
      }));
      setSelectedLang(lang);
      onToast(`${translated.languageLabel} 가정통신문 번역을 완료했습니다.`);
    } catch (err) {
      onToast(
        err instanceof Error ? err.message : "다국어 번역 중 오류가 발생했습니다."
      );
    } finally {
      setTranslating(false);
    }
  };

  const handleDownloadBilingualHwpx = async () => {
    if (selectedLang === "ko") return;
    const filename = await downloadHwpxFile(plan, "bilingual_notice", {
      bilingualLang: selectedLang,
    });
    onToast(`다국어 병기 가정통신문(${filename}) 다운로드를 시작했습니다.`);
  };

  const handleCopyMobile = async () => {
    const textToCopy = activeTranslation
      ? `${plan.parentNotice.mobileAlertText}\n\n------------------------------\n${activeTranslation.mobileAlertText}`
      : plan.parentNotice.mobileAlertText;

    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedMobile(true);
      onToast(
        activeTranslation
          ? "한국어+외국어 병기 모바일 알림장을 복사했습니다."
          : "e알리미·하이클래스용 알림장 문구를 복사했습니다."
      );
      setTimeout(() => setCopiedMobile(false), 2000);
    } catch {
      onToast("클립보드 복사에 실패했습니다.");
    }
  };

  return (
    <div className="mx-auto max-w-[920px] space-y-5">
      {/* Sync toggle & Multicultural Translation Bar */}
      <div className="no-print space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200/80 bg-blue-50/60 px-4 py-2.5 text-xs">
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

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 font-bold text-slate-700">
              <Globe className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
              다문화 다국어 병기:
            </span>
            <button
              type="button"
              onClick={() => setSelectedLang("ko")}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                selectedLang === "ko"
                  ? "bg-[#1E3A8A] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              한국어 단독
            </button>
            {NOTICE_LANGUAGES.map((lang) => {
              const hasCached = Boolean(plan.translatedNotices?.[lang.code]);
              const isSelected = selectedLang === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  disabled={translating}
                  onClick={() => {
                    if (hasCached || (lang.code === "en" && !apiKey.trim())) {
                      setSelectedLang(lang.code);
                    } else {
                      handleTranslate(lang.code);
                    }
                  }}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50 ${
                    isSelected
                      ? "bg-[#1E3A8A] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {lang.label}
                  {hasCached ? " ✓" : ""}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            {selectedLang !== "ko" && (
              <>
                {apiKey.trim() && (
                  <button
                    type="button"
                    disabled={translating}
                    onClick={() => handleTranslate(selectedLang)}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    {translating ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3 w-3" />
                    )}
                    AI 재번역
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDownloadBilingualHwpx}
                  disabled={!activeTranslation}
                  className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-40"
                >
                  <Download className="h-3 w-3" />
                  병기 .hwpx
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Section 1: A4 Parent Notice + Detachable Consent Form */}
      <article className="a4-document-sheet p-6 sm:p-9">
        <header className="border-b-2 border-[#1E3A8A] pb-4 text-center">
          <p className="text-xs font-bold tracking-widest text-[#1E3A8A]">
            {schoolLabel} 가정통신문
            {activeTranslation ? ` (${activeTranslation.languageLabel} 병기)` : ""}
          </p>
          <input
            type="text"
            aria-label="가정통신문 제목"
            value={plan.parentNotice.headline}
            onChange={(e) => updateNotice({ headline: e.target.value })}
            className="inline-edit-field mt-1.5 w-full rounded px-2 py-1 text-center text-lg font-bold text-slate-950 sm:text-xl"
          />
          {activeTranslation && (
            <p
              data-testid="bilingual-headline"
              className="mt-1 text-sm font-medium text-slate-600"
            >
              {activeTranslation.headline}
            </p>
          )}
        </header>

        {/* Greeting */}
        <div className="mt-5 space-y-2">
          <textarea
            aria-label="학부모 인사말"
            rows={4}
            value={plan.parentNotice.greeting}
            onChange={(e) => updateNotice({ greeting: e.target.value })}
            className="inline-edit-field w-full rounded px-2 py-1.5 text-sm leading-7 text-slate-800"
          />
          {activeTranslation && (
            <p className="rounded-md bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">
              {activeTranslation.greeting}
            </p>
          )}
        </div>

        {/* Summary Table */}
        <section className="mt-5">
          <h3 className="text-sm font-bold text-[#1E3A8A]">
            1. 현장체험학습 운영 개요{activeTranslation ? " / Overview" : ""}
          </h3>
          <div className="mt-2 overflow-hidden rounded-md border border-slate-300">
            <table className="w-full border-collapse text-xs">
              <tbody>
                {plan.parentNotice.summaryItems.map((row, idx) => {
                  const trRow = activeTranslation?.summaryItems[idx];
                  return (
                    <tr key={idx} className="border-b border-slate-200">
                      <th
                        scope="row"
                        className="w-28 border-r border-slate-200 bg-slate-100 px-3 py-2 text-center font-bold text-slate-700 sm:w-36"
                      >
                        <div>{row.label}</div>
                        {trRow && (
                          <div className="mt-0.5 text-[10px] font-medium text-slate-500">
                            {trRow.label}
                          </div>
                        )}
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
                        {trRow && (
                          <p className="mt-0.5 px-1 text-[11px] text-slate-500">
                            {trRow.value}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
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
          <h3 className="text-sm font-bold text-[#1E3A8A]">
            2. 준비물 및 복장 안내{activeTranslation ? " / What to Bring" : ""}
          </h3>
          <ul className="mt-2 space-y-1.5 pl-2 text-sm text-slate-800">
            {plan.parentNotice.preparationItems.map((item, idx) => (
              <li key={idx}>
                <div className="flex items-start gap-2">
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
                </div>
                {activeTranslation?.preparationItems[idx] && (
                  <p className="pl-6 text-xs text-slate-500">
                    {activeTranslation.preparationItems[idx]}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* Safety notice */}
        <section className="mt-5 space-y-2">
          <h3 className="text-sm font-bold text-[#1E3A8A]">
            3. 안전 및 건강 관리 안내{activeTranslation ? " / Safety & Health" : ""}
          </h3>
          <textarea
            aria-label="학부모 안전 안내"
            rows={3}
            value={plan.parentNotice.safetyNotice}
            onChange={(e) => updateNotice({ safetyNotice: e.target.value })}
            className="inline-edit-field w-full rounded px-2 py-1 text-sm leading-relaxed text-slate-800"
          />
          {activeTranslation && (
            <p className="rounded-md bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">
              {activeTranslation.safetyNotice}
            </p>
          )}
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
            <div>
              <h3 className="text-sm font-bold text-slate-950">
                {plan.meta.grade} 현장체험학습({plan.meta.placeName}) 참가 동의서
              </h3>
              {activeTranslation && (
                <p className="text-xs text-slate-500">{activeTranslation.consentTitle}</p>
              )}
            </div>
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
                    [ &nbsp;&nbsp; ] 참가함{activeTranslation ? " (Agree)" : ""} &nbsp;&nbsp;&nbsp;&nbsp; [ &nbsp;&nbsp; ] 불참함{activeTranslation ? " (Disagree)" : ""} (사유: &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;)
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
          {activeTranslation && (
            <p className="mt-1 text-center text-[11px] text-slate-500">
              {activeTranslation.consentAgreementLine}
            </p>
          )}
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
              {activeTranslation ? ` (${activeTranslation.languageLabel} 병기)` : ""}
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
        {activeTranslation && (
          <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs leading-relaxed whitespace-pre-line text-slate-700">
            {activeTranslation.mobileAlertText}
          </div>
        )}
      </section>
    </div>
  );
}
