import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Bus,
  Calculator,
  Check,
  ChevronDown,
  ClipboardCheck,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  IdCard,
  Landmark,
  Loader2,
  Mail,
  MapPinned,
  Package,
  Presentation,
  Printer,
  Redo2,
  RefreshCw,
  Undo2,
  Users,
} from "lucide-react";
import {
  buildPlainTextDocument,
  downloadHwpxFile,
} from "../services/hwpx/hwpxBuilder";
import { downloadSafetyDeckPptx } from "../services/pptx/safetyDeckBuilder";
import type {
  ApprovalLineConfig,
  FieldTripPlan,
  HwpxExportMode,
  RequerySection,
} from "../types/fieldTrip";

interface ExportMenuProps {
  plan: FieldTripPlan;
  hasApiKey: boolean;
  isBusy: boolean;
  canUndo: boolean;
  canRedo: boolean;
  lastSavedAt: string | null;
  onUndo: () => void;
  onRedo: () => void;
  onChangeApprovalLine: (mode: ApprovalLineConfig) => void;
  onRequerySection: (section: RequerySection) => void;
  onToast: (message: string) => void;
}

const APPROVAL_OPTIONS: Array<{ value: ApprovalLineConfig; label: string }> = [
  { value: "4step", label: "4칸 결재" },
  { value: "3step", label: "3칸 결재" },
  { value: "none", label: "숨김" },
];

export function ExportMenu({
  plan,
  hasApiKey,
  isBusy,
  canUndo,
  canRedo,
  lastSavedAt,
  onUndo,
  onRedo,
  onChangeApprovalLine,
  onRequerySection,
  onToast,
}: ExportMenuProps) {
  const [hwpxOpen, setHwpxOpen] = useState(false);
  const [requeryOpen, setRequeryOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [exportingMode, setExportingMode] = useState<HwpxExportMode | null>(null);
  const [exportingPptx, setExportingPptx] = useState(false);

  const hwpxRef = useRef<HTMLDivElement>(null);
  const requeryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (hwpxRef.current && !hwpxRef.current.contains(e.target as Node)) {
        setHwpxOpen(false);
      }
      if (requeryRef.current && !requeryRef.current.contains(e.target as Node)) {
        setRequeryOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const handleDownloadHwpx = async (mode: HwpxExportMode) => {
    setHwpxOpen(false);
    setExportingMode(mode);
    try {
      const filename = await downloadHwpxFile(plan, mode);
      onToast(`한글 문서(${filename}) 다운로드를 시작했습니다.`);
    } catch (err) {
      onToast(
        err instanceof Error
          ? `.hwpx 생성 오류: ${err.message}`
          : ".hwpx 파일 생성 중 오류가 발생했습니다."
      );
    } finally {
      setExportingMode(null);
    }
  };

  const handleDownloadPptx = async () => {
    setExportingPptx(true);
    try {
      const filename = await downloadSafetyDeckPptx(plan);
      onToast(`안전교육 슬라이드(${filename}) 다운로드를 시작했습니다.`);
    } catch (err) {
      onToast(
        err instanceof Error
          ? `.pptx 생성 오류: ${err.message}`
          : ".pptx 슬라이드 생성 중 오류가 발생했습니다."
      );
    } finally {
      setExportingPptx(false);
    }
  };

  const handleCopyText = async () => {
    const text = buildPlainTextDocument(plan, "combined");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onToast("기본계획서·예산·가정통신문 전체 텍스트를 클립보드에 복사했습니다.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast("클립보드 복사에 실패했습니다. 브라우저 권한을 확인해 주세요.");
    }
  };

  const currentApproval = plan.approvalLine ?? "4step";

  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5 sm:px-5">
      <div className="flex flex-wrap items-center gap-2">
        {/* .hwpx Download Dropdown (9 official & student forms + bilingual inside Tab 4) */}
        <div ref={hwpxRef} className="relative">
          <button
            type="button"
            disabled={exportingMode !== null}
            onClick={() => {
              setHwpxOpen((prev) => !prev);
              setRequeryOpen(false);
            }}
            aria-expanded={hwpxOpen}
            aria-haspopup="menu"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-[#1D4ED8] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{exportingMode ? ".hwpx 생성 중..." : ".hwpx 한글 다운로드"}</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
          </button>

          {hwpxOpen && (
            <div
              role="menu"
              className="absolute left-0 top-full z-30 mt-1.5 max-h-[76dvh] w-82 max-w-[92vw] overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl"
            >
              {/* Approval line setting inside dropdown */}
              <div className="mb-2 rounded-lg bg-slate-50 px-2.5 py-2">
                <span className="block text-[10px] font-bold text-slate-500">
                  공문 결재란 표시 옵션
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-1">
                  {APPROVAL_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeApprovalLine(opt.value)}
                      className={`rounded px-1.5 py-1 text-[10px] font-semibold transition-colors ${
                        currentApproval === opt.value
                          ? "bg-[#1E3A8A] text-white"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <p className="px-2.5 py-1 text-[10px] font-bold tracking-wide text-slate-400">
                기안 · 학부모 배부 문서
              </p>
              <button
                type="button"
                role="menuitem"
                onClick={() => handleDownloadHwpx("plan")}
                className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-slate-50"
              >
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A]" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    기본계획서 + 안전·예산표 (.hwpx)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    내부 결재 기안 붙임용 (결재란·페이지번호 포함)
                  </p>
                </div>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => handleDownloadHwpx("notice")}
                className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-slate-50"
              >
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    가정통신문 + 참가동의서 (.hwpx)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    학부모 배부용 단독 문서 (하단 절취선 포함)
                  </p>
                </div>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => handleDownloadHwpx("combined")}
                className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-blue-50/60"
              >
                <Package className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                <div>
                  <p className="text-xs font-bold text-[#1E3A8A]">
                    전체 통합 패키지 (.hwpx)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    기안서~예산표 + 페이지 나누기 + 가정통신문
                  </p>
                </div>
              </button>

              <div className="my-1.5 border-t border-slate-100" />
              <p className="px-2.5 py-1 text-[10px] font-bold tracking-wide text-slate-400">
                실무 부속 공문 서식
              </p>

              <button
                type="button"
                role="menuitem"
                onClick={() => handleDownloadHwpx("pre_visit")}
                className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-slate-50"
              >
                <MapPinned className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    사전답사 보고서 (.hwpx)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    주차·식당·응급실 점검표 + 답사 사진 첨부란
                  </p>
                </div>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => handleDownloadHwpx("bus_check")}
                className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-slate-50"
              >
                <Bus className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    전세버스 출발 전 안전점검표 (.hwpx)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    1호차~{plan.meta.busCount}호차 음주·안전띠·소화기 10개 항목
                  </p>
                </div>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => handleDownloadHwpx("bus_roster")}
                className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-slate-50"
              >
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    호차별 배차·인원 점검표 (.hwpx)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    호차별 학급·인원 배정표 + 4단계 출석 확인란
                  </p>
                </div>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => handleDownloadHwpx("settlement")}
                className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-slate-50"
              >
                <FileSpreadsheet className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    결과보고서 및 정산서 (.hwpx)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    예산 대비 실집행액·잔액·1인당 환불액 자동 반영
                  </p>
                </div>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => handleDownloadHwpx("council_agenda")}
                className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-slate-50"
              >
                <Landmark className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A]" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    학교운영위원회 심의 안건서 (.hwpx)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    의안번호·수익자부담경비·저소득층 지원·안전대책
                  </p>
                </div>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => handleDownloadHwpx("edufine_budget")}
                className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-slate-50"
              >
                <Calculator className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    K-에듀파인 산출기초서 (.hwpx)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    수익자부담·학교회계 세출 요약 및 단가×수량 산출표
                  </p>
                </div>
              </button>

              <div className="my-1.5 border-t border-slate-100" />
              <p className="px-2.5 py-1 text-[10px] font-bold tracking-wide text-slate-400">
                학생 지도 · 현장 배부 자료
              </p>

              <button
                type="button"
                role="menuitem"
                onClick={() => handleDownloadHwpx("worksheet")}
                className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-slate-50"
              >
                <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    학생용 현장 탐구 활동지 (.hwpx)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {plan.meta.schoolLevel} 맞춤형 사전 질문·미션·안전약속·소감
                  </p>
                </div>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => handleDownloadHwpx("safety_cards")}
                className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-left hover:bg-slate-50"
              >
                <IdCard className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    학생 미아방지 안전카드 A4 8분할 (.hwpx)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    호차·집결지·미아 대처 3단계 절취형 목걸이 카드
                  </p>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Safety Education PPTX Direct Download Button */}
        <button
          type="button"
          onClick={handleDownloadPptx}
          disabled={exportingPptx}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-50"
          title="교실 투사용 출발 전 안전교육 슬라이드(.pptx) 즉시 생성"
        >
          {exportingPptx ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Presentation className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
          )}
          <span>{exportingPptx ? "PPT 생성 중..." : "안전교육 .pptx"}</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          <Printer className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
          <span className="hidden sm:inline">A4 인쇄</span>
        </button>

        <button
          type="button"
          onClick={handleCopyText}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
          )}
          <span className="hidden md:inline">{copied ? "복사됨" : "텍스트 복사"}</span>
        </button>

        {/* Undo / Redo */}
        <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="실행 취소 (Ctrl+Z)"
            aria-label="실행 취소"
            className="rounded-md p-1 text-slate-600 transition-colors hover:bg-white hover:text-slate-900 disabled:opacity-35"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="다시 실행 (Ctrl+Y)"
            aria-label="다시 실행"
            className="rounded-md p-1 text-slate-600 transition-colors hover:bg-white hover:text-slate-900 disabled:opacity-35"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {lastSavedAt && (
          <span
            className="hidden items-center gap-1 text-[11px] tabular-nums text-slate-400 xl:inline-flex"
            title="편집 내용은 브라우저에 자동 임시저장됩니다"
          >
            <ClipboardCheck className="h-3 w-3 text-emerald-600" aria-hidden="true" />
            자동저장{" "}
            {new Date(lastSavedAt).toLocaleTimeString("ko-KR", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        )}

        {/* Selective section re-query dropdown */}
        <div ref={requeryRef} className="relative">
          <button
            type="button"
            disabled={isBusy || !hasApiKey}
            onClick={() => {
              setRequeryOpen((prev) => !prev);
              setHwpxOpen(false);
            }}
            title={
              hasApiKey
                ? "무료 Maps/Search 쿼리 할당량을 아끼기 위해 필요한 섹션만 선택 재조회합니다"
                : "API 키를 설정하면 선택 섹션 재조회를 사용할 수 있습니다"
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isBusy ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>선택 재조회</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
          </button>

          {requeryOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full z-30 mt-1.5 w-68 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setRequeryOpen(false);
                  onRequerySection("maps");
                }}
                className="block w-full rounded-lg px-3 py-2 text-left hover:bg-slate-50"
              >
                <p className="text-xs font-bold text-slate-900">
                  지도·안전 정보만 재조회 (Maps)
                </p>
                <p className="text-[11px] text-slate-500">
                  대형버스 주차·식당·응급실 정보 최신화
                </p>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setRequeryOpen(false);
                  onRequerySection("search");
                }}
                className="block w-full rounded-lg px-3 py-2 text-left hover:bg-slate-50"
              >
                <p className="text-xs font-bold text-slate-900">
                  최신 요금·운영만 재조회 (Search)
                </p>
                <p className="text-[11px] text-slate-500">
                  입장료·휴무일·예약정보 재검색 및 예산 단가 갱신
                </p>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setRequeryOpen(false);
                  onRequerySection("document");
                }}
                className="block w-full rounded-lg px-3 py-2 text-left hover:bg-slate-50"
              >
                <p className="text-xs font-bold text-slate-900">
                  공문 문안만 재작성 (검색 캐시 재사용)
                </p>
                <p className="text-[11px] text-slate-500">
                  Maps/Search 쿼리를 소모하지 않고 Stage 3만 재실행
                </p>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
