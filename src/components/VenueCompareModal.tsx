import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  Scale,
  Sparkles,
  X,
} from "lucide-react";
import { formatKrw } from "../services/budgetCalculator";
import { downloadComparisonMinutesHwpx } from "../services/hwpx/builders/comparisonMinutesSectionXml";
import {
  compareCandidateVenues,
  createSampleComparisonReport,
} from "../services/venueComparisonService";
import type { VenueComparisonReport } from "../types/comparison";
import type { FieldTripFormInput, UnitPricePresets } from "../types/fieldTrip";

interface VenueCompareModalProps {
  isOpen: boolean;
  apiKey: string;
  form: FieldTripFormInput;
  presets: UnitPricePresets;
  onClose: () => void;
  onApplySelectedVenue: (placeName: string) => void;
  onOpenApiKeyModal: () => void;
  onToast: (message: string) => void;
}

export function VenueCompareModal({
  isOpen,
  apiKey,
  form,
  presets,
  onClose,
  onApplySelectedVenue,
  onOpenApiKeyModal,
  onToast,
}: VenueCompareModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [candidates, setCandidates] = useState<[string, string, string]>([
    form.placeName || "국립과천과학관",
    "용인 한국민속촌",
    "국립중앙박물관",
  ]);
  const [report, setReport] = useState<VenueComparisonReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      if (form.placeName.trim()) {
        setCandidates((prev) => [form.placeName.trim(), prev[1], prev[2]]);
      }
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen, form.placeName]);

  // Safari fallback for closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };
    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  const updateCandidate = (idx: 0 | 1 | 2, value: string) => {
    setCandidates((prev) => {
      const next: [string, string, string] = [...prev] as [string, string, string];
      next[idx] = value;
      return next;
    });
  };

  const handleAnalyzeWithAi = async () => {
    if (!apiKey.trim()) {
      onClose();
      onOpenApiKeyModal();
      return;
    }
    setErrorMsg(null);
    setIsLoading(true);
    try {
      const result = await compareCandidateVenues(apiKey, form, candidates, presets);
      setReport(result);
      onToast(`${result.candidates.length}개 후보지 비교 분석을 완료했습니다.`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "후보지 비교 분석 중 오류가 발생했습니다."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSampleComparison = () => {
    setErrorMsg(null);
    setCandidates(["국립과천과학관", "용인 한국민속촌", "국립중앙박물관"]);
    const sample = createSampleComparisonReport(form, presets);
    setReport(sample);
    onToast("샘플 후보지 3곳 비교표를 불러왔습니다.");
  };

  const handleDownloadMinutes = async () => {
    if (!report) return;
    setIsExporting(true);
    try {
      const filename = await downloadComparisonMinutesHwpx(report);
      onToast(`학년 선정 협의록(${filename}) 다운로드를 시작했습니다.`);
    } catch (err) {
      onToast(
        err instanceof Error
          ? `협의록 생성 오류: ${err.message}`
          : "협의록 .hwpx 생성에 실패했습니다."
      );
    } finally {
      setIsExporting(false);
    }
  };

  const handleApplySelected = () => {
    if (!report) return;
    const chosen = report.candidates[report.selectedIndex] ?? report.candidates[0];
    if (!chosen) return;
    onApplySelectedVenue(chosen.placeName);
    onClose();
  };

  const selectedCandidate = report
    ? report.candidates[report.selectedIndex] ?? report.candidates[0]
    : null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="venue-compare-modal-title"
      onClose={onClose}
      className="dialog-wide"
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="flex max-h-[92dvh] w-[min(96vw,960px)] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#1E3A8A]">
              <Scale className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h1
                id="venue-compare-modal-title"
                className="text-base font-bold text-slate-900"
              >
                체험학습 후보지 비교 분석 &amp; 학년 선정 협의록
              </h1>
              <p className="text-[11px] text-slate-500">
                {form.schoolLevel} {form.grade} · 학생 {form.studentCount}명 · 교사{" "}
                {form.teacherCount}명 기준 (단일 검색 1회 호출 + 결정론적 1인당 경비 산출)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Candidate Inputs */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {([0, 1, 2] as const).map((idx) => (
                <div key={idx}>
                  <label
                    htmlFor={`compare-candidate-${idx}`}
                    className="block text-xs font-semibold text-slate-700"
                  >
                    후보지 {idx + 1} {idx < 2 ? <span className="text-red-600">*</span> : "(선택)"}
                  </label>
                  <input
                    id={`compare-candidate-${idx}`}
                    type="text"
                    value={candidates[idx]}
                    onChange={(e) => updateCandidate(idx, e.target.value)}
                    placeholder={
                      idx === 0
                        ? "예: 국립과천과학관"
                        : idx === 1
                          ? "예: 용인 한국민속촌"
                          : "예: 국립중앙박물관"
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>
              ))}
            </div>

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-slate-500">
                실제 무료 Google Search 할당량을 아끼기 위해 2~3곳을 1회 통합 조회합니다.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="load-sample-comparison-btn"
                  onClick={handleLoadSampleComparison}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  샘플 3곳 비교 보기
                </button>
                <button
                  type="button"
                  data-testid="run-ai-comparison-btn"
                  onClick={handleAnalyzeWithAi}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs hover:bg-[#1D4ED8] disabled:opacity-50"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>후보지 비교 분석 중...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>
                        {apiKey.trim()
                          ? "AI 후보지 비교 분석 (1회 조회)"
                          : "API 키 설정 후 AI 비교"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          {/* Comparison Result */}
          {report ? (
            <div className="space-y-4">
              {/* Comparison Table */}
              <div
                tabIndex={0}
                role="region"
                aria-label="후보지 비교 검토표"
                className="table-scroll-region rounded-lg border border-slate-300"
              >
                <table className="w-full min-w-[680px] border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-300 bg-slate-100 text-slate-900">
                      <th
                        scope="col"
                        className="w-32 border-r border-slate-300 px-3 py-2.5 text-center font-bold"
                      >
                        검토 항목
                      </th>
                      {report.candidates.map((c, idx) => {
                        const isSelected = report.selectedIndex === idx;
                        const isRec = report.recommendedIndex === idx;
                        return (
                          <th
                            key={`${c.placeName}-${idx}`}
                            scope="col"
                            className={`border-r border-slate-300 px-3 py-2.5 text-left last:border-r-0 ${
                              isSelected ? "bg-blue-50/90" : ""
                            }`}
                          >
                            <label className="flex cursor-pointer items-start gap-2">
                              <input
                                type="radio"
                                name="selected-venue-candidate"
                                checked={isSelected}
                                onChange={() =>
                                  setReport((prev) =>
                                    prev ? { ...prev, selectedIndex: idx } : prev
                                  )
                                }
                                className="mt-0.5 h-4 w-4 accent-[#1E3A8A]"
                              />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-bold text-slate-950">
                                    {idx + 1}안. {c.placeName}
                                  </span>
                                  {isRec && (
                                    <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-[#1E3A8A]">
                                      AI 추천
                                    </span>
                                  )}
                                  {isSelected && (
                                    <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                                      선정
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-[11px] font-normal text-slate-500">
                                  {c.regionOrAddress}
                                </p>
                              </div>
                            </label>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-slate-200">
                      <th
                        scope="row"
                        className="border-r border-slate-200 bg-slate-50 px-3 py-2 text-center font-semibold text-slate-700"
                      >
                        예상 1인당 경비
                      </th>
                      {report.candidates.map((c, idx) => (
                        <td
                          key={`cost-${idx}`}
                          className={`border-r border-slate-200 px-3 py-2 font-extrabold tabular-nums last:border-r-0 ${
                            report.selectedIndex === idx
                              ? "bg-blue-50/40 text-[#1E3A8A]"
                              : "text-slate-900"
                          }`}
                        >
                          {formatKrw(c.estimatedPerStudentCost)}
                        </td>
                      ))}
                    </tr>
                    <tr className="border-b border-slate-200">
                      <th
                        scope="row"
                        className="border-r border-slate-200 bg-slate-50 px-3 py-2 text-center font-semibold text-slate-700"
                      >
                        학생 단체 입장료
                      </th>
                      {report.candidates.map((c, idx) => (
                        <td
                          key={`fee-${idx}`}
                          className="border-r border-slate-200 px-3 py-2 tabular-nums text-slate-800 last:border-r-0"
                        >
                          {c.studentGroupFee === 0
                            ? "무료 (0원)"
                            : formatKrw(c.studentGroupFee)}{" "}
                          <span className="text-[11px] text-slate-500">
                            (교사 {c.teacherFreeAdmission ? "무료" : "유료"})
                          </span>
                        </td>
                      ))}
                    </tr>
                    <tr className="border-b border-slate-200">
                      <th
                        scope="row"
                        className="border-r border-slate-200 bg-slate-50 px-3 py-2 text-center font-semibold text-slate-700"
                      >
                        대형버스 주차
                      </th>
                      {report.candidates.map((c, idx) => (
                        <td
                          key={`bus-${idx}`}
                          className="border-r border-slate-200 px-3 py-2 text-slate-700 last:border-r-0"
                        >
                          <span
                            className={`mr-1.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              c.busAccessRating === "우수"
                                ? "bg-emerald-100 text-emerald-800"
                                : c.busAccessRating === "보통"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {c.busAccessRating}
                          </span>
                          <span>{c.busParkingNote}</span>
                        </td>
                      ))}
                    </tr>
                    <tr className="border-b border-slate-200">
                      <th
                        scope="row"
                        className="border-r border-slate-200 bg-slate-50 px-3 py-2 text-center font-semibold text-slate-700"
                      >
                        우천 대응성
                      </th>
                      {report.candidates.map((c, idx) => (
                        <td
                          key={`rain-${idx}`}
                          className="border-r border-slate-200 px-3 py-2 last:border-r-0"
                        >
                          <span
                            className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              c.rainyDaySuitability === "실내 가능"
                                ? "bg-emerald-100 text-emerald-800"
                                : c.rainyDaySuitability === "부분 실내"
                                  ? "bg-blue-100 text-blue-800"
                                  : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {c.rainyDaySuitability}
                          </span>
                        </td>
                      ))}
                    </tr>
                    <tr className="border-b border-slate-200">
                      <th
                        scope="row"
                        className="border-r border-slate-200 bg-slate-50 px-3 py-2 text-center font-semibold text-slate-700"
                      >
                        인근 응급실
                      </th>
                      {report.candidates.map((c, idx) => (
                        <td
                          key={`er-${idx}`}
                          className="border-r border-slate-200 px-3 py-2 text-slate-700 last:border-r-0"
                        >
                          {c.nearestHospital}
                        </td>
                      ))}
                    </tr>
                    <tr className="border-b border-slate-200">
                      <th
                        scope="row"
                        className="border-r border-slate-200 bg-slate-50 px-3 py-2 text-center font-semibold text-slate-700"
                      >
                        정기 휴무일
                      </th>
                      {report.candidates.map((c, idx) => (
                        <td
                          key={`closed-${idx}`}
                          className="border-r border-slate-200 px-3 py-2 text-slate-700 last:border-r-0"
                        >
                          {c.closedDays}
                        </td>
                      ))}
                    </tr>
                    <tr className="border-b border-slate-200">
                      <th
                        scope="row"
                        className="border-r border-slate-200 bg-slate-50 px-3 py-2 text-center font-semibold text-slate-700"
                      >
                        교육과정 연계
                      </th>
                      {report.candidates.map((c, idx) => (
                        <td
                          key={`curr-${idx}`}
                          className="border-r border-slate-200 px-3 py-2 text-slate-800 last:border-r-0"
                        >
                          {c.curriculumLink}
                        </td>
                      ))}
                    </tr>
                    <tr className="border-b border-slate-200 align-top">
                      <th
                        scope="row"
                        className="border-r border-slate-200 bg-slate-50 px-3 py-2 text-center font-semibold text-emerald-800"
                      >
                        장점
                      </th>
                      {report.candidates.map((c, idx) => (
                        <td
                          key={`pros-${idx}`}
                          className="border-r border-slate-200 px-3 py-2 text-slate-700 last:border-r-0"
                        >
                          <ul className="list-disc space-y-1 pl-4">
                            {c.pros.map((p, i) => (
                              <li key={i}>{p}</li>
                            ))}
                          </ul>
                        </td>
                      ))}
                    </tr>
                    <tr className="align-top">
                      <th
                        scope="row"
                        className="border-r border-slate-200 bg-slate-50 px-3 py-2 text-center font-semibold text-amber-800"
                      >
                        유의·단점
                      </th>
                      {report.candidates.map((c, idx) => (
                        <td
                          key={`cons-${idx}`}
                          className="border-r border-slate-200 px-3 py-2 text-slate-700 last:border-r-0"
                        >
                          <ul className="list-disc space-y-1 pl-4">
                            {c.cons.map((cn, i) => (
                              <li key={i}>{cn}</li>
                            ))}
                          </ul>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Editable Selection Reason */}
              <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-3.5">
                <label
                  htmlFor="compare-selection-reason"
                  className="block text-xs font-bold text-[#1E3A8A]"
                >
                  최종 선정 사유 (학년 협의록 .hwpx에 그대로 기재됩니다)
                </label>
                <textarea
                  id="compare-selection-reason"
                  rows={2}
                  value={report.selectionReason}
                  onChange={(e) =>
                    setReport((prev) =>
                      prev ? { ...prev, selectionReason: e.target.value } : prev
                    )
                  }
                  className="mt-1.5 w-full rounded-md border border-blue-200 bg-white px-3 py-2 text-xs leading-relaxed text-slate-800 focus:border-[#1D4ED8] focus:outline-none"
                />
                {report.citations.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span className="font-semibold">참고 출처:</span>
                    {report.citations.map((c) => (
                      <a
                        key={c.url}
                        href={c.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 text-[#1D4ED8] hover:underline"
                      >
                        <span>{c.title}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/40 px-6 py-12 text-center">
              <Scale className="h-8 w-8 text-slate-400" aria-hidden="true" />
              <p className="mt-3 text-sm font-bold text-slate-700">
                후보지 2~3곳을 입력하고 비교 분석을 시작해 보세요
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                예상 1인당 경비·버스 주차·응급실·우천 대응성을 한눈에 비교하고, 학년 선정 협의록(
                <code className="font-mono">.hwpx</code>)으로 즉시 출력할 수 있습니다.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-3.5">
          <p className="text-xs text-slate-600">
            {selectedCandidate ? (
              <>
                선택된 최종 장소:{" "}
                <strong className="text-[#1E3A8A]">{selectedCandidate.placeName}</strong> (예상
                1인당 {formatKrw(selectedCandidate.estimatedPerStudentCost)})
              </>
            ) : (
              "후보지 비교 후 최종 장소를 선택하세요."
            )}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              닫기
            </button>
            <button
              type="button"
              data-testid="download-comparison-minutes-btn"
              disabled={!report || isExporting}
              onClick={handleDownloadMinutes}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3A8A] bg-white px-3.5 py-2 text-xs font-bold text-[#1E3A8A] hover:bg-blue-50 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              {isExporting ? "협의록 생성 중..." : "학년 선정 협의록 .hwpx"}
            </button>
            <button
              type="button"
              data-testid="apply-compared-venue-btn"
              disabled={!selectedCandidate}
              onClick={handleApplySelected}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#1D4ED8] disabled:opacity-40"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              선정 장소로 기안 조건 적용
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
