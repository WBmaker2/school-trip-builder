import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FileText,
  Mail,
  Package,
  Printer,
  RefreshCw,
} from "lucide-react";
import {
  buildPlainTextDocument,
  downloadHwpxFile,
} from "../services/hwpx/hwpxBuilder";
import type {
  FieldTripPlan,
  HwpxExportMode,
  RequerySection,
} from "../types/fieldTrip";

interface ExportMenuProps {
  plan: FieldTripPlan;
  hasApiKey: boolean;
  isBusy: boolean;
  onRequerySection: (section: RequerySection) => void;
  onToast: (message: string) => void;
}

export function ExportMenu({
  plan,
  hasApiKey,
  isBusy,
  onRequerySection,
  onToast,
}: ExportMenuProps) {
  const [hwpxOpen, setHwpxOpen] = useState(false);
  const [requeryOpen, setRequeryOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [exportingMode, setExportingMode] = useState<HwpxExportMode | null>(null);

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

  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5 sm:px-5">
      <div className="flex flex-wrap items-center gap-2">
        {/* .hwpx Download Dropdown */}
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
              className="absolute left-0 top-full z-30 mt-1.5 w-72 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => handleDownloadHwpx("plan")}
                className="flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left hover:bg-slate-50"
              >
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A]" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    기본계획서 + 안전·예산표 (.hwpx)
                  </p>
                  <p className="text-[11px] text-slate-500">
                    학교 내부 결재 기안문 붙임용
                  </p>
                </div>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => handleDownloadHwpx("notice")}
                className="flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left hover:bg-slate-50"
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
              <div className="my-1 border-t border-slate-100" />
              <button
                type="button"
                role="menuitem"
                onClick={() => handleDownloadHwpx("combined")}
                className="flex w-full items-start gap-2.5 rounded-lg px-3 py-2 text-left hover:bg-blue-50/60"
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
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          <Printer className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
          <span>A4 인쇄 / PDF</span>
        </button>

        <button
          type="button"
          onClick={handleCopyText}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
          )}
          <span>{copied ? "복사됨" : "문서 텍스트 복사"}</span>
        </button>
      </div>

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
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isBusy ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>선택 섹션 재조회</span>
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
  );
}
