import {
  Building2,
  Bus,
  Download,
  FolderOpen,
  KeyRound,
  Moon,
  ShieldCheck,
  Sun,
  WifiOff,
} from "lucide-react";
import { GEMINI_MODEL } from "../services/geminiClient";

interface HeaderBarProps {
  hasApiKey: boolean;
  savedCount: number;
  schoolProfileName?: string;
  isOnline: boolean;
  isDark: boolean;
  canInstallPwa: boolean;
  onToggleDarkMode: () => void;
  onInstallPwa: () => void;
  onOpenSchoolProfile: () => void;
  onOpenApiKeyModal: () => void;
  onOpenSavedDrawer: () => void;
}

export function HeaderBar({
  hasApiKey,
  savedCount,
  schoolProfileName,
  isOnline,
  isDark,
  canInstallPwa,
  onToggleDarkMode,
  onInstallPwa,
  onOpenSchoolProfile,
  onOpenApiKeyModal,
  onOpenSavedDrawer,
}: HeaderBarProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-15 max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1E3A8A] text-white shadow-xs">
            <Bus className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-[15px] font-bold tracking-tight text-slate-900 sm:text-base">
              현장체험학습 코스·안전·예산 기안서 빌더
            </h1>
            <p className="hidden truncate text-xs text-slate-500 md:block">
              후보지 비교 · 학운위·에듀파인 · 안전교육(.pptx) · 한글 서식 13종(.hwpx) · 야간 현장체크
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Night / Field Dark Mode toggle */}
          <button
            type="button"
            data-testid="header-dark-mode-toggle"
            aria-pressed={isDark}
            onClick={onToggleDarkMode}
            title={isDark ? "주간(화이트) 모드로 전환" : "야간·버스 인솔 다크모드로 전환 (인쇄는 항상 흰 종이 유지)"}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              isDark
                ? "border-indigo-400/50 bg-indigo-950/70 text-indigo-200 hover:bg-indigo-900/70"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {isDark ? (
              <Sun className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            ) : (
              <Moon className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
            )}
            <span className="hidden xl:inline">{isDark ? "주간모드" : "야간모드"}</span>
          </button>
          {/* Offline status indicator */}
          {!isOnline && (
            <span
              role="status"
              data-testid="offline-badge"
              className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900"
            >
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
              오프라인 모드
            </span>
          )}

          {/* PWA Install button when browser supports install prompt */}
          {canInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-[#1E3A8A] hover:bg-blue-100"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">앱 설치</span>
            </button>
          )}

          {/* Model & API connection status badge */}
          <button
            type="button"
            onClick={onOpenApiKeyModal}
            className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors lg:inline-flex ${
              hasApiKey
                ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
            }`}
            title="Gemini API 키 연결 상태"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                hasApiKey ? "bg-emerald-500" : "bg-amber-500"
              }`}
              aria-hidden="true"
            />
            {hasApiKey ? (
              <span>
                <code className="font-mono text-[11px]">{GEMINI_MODEL}</code> 연결됨
              </span>
            ) : (
              <span>API 키 미설정</span>
            )}
          </button>

          {/* School Profile button */}
          <button
            type="button"
            onClick={onOpenSchoolProfile}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 hover:text-slate-900"
            title="우리 학교 기본 프로필 (학교명·출발지역·결재선·단가)"
          >
            <Building2 className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
            <span className="hidden md:inline">
              {schoolProfileName ? schoolProfileName : "학교 프로필"}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenApiKeyModal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] sm:px-3"
          >
            <KeyRound className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
            <span>API 키 설정</span>
          </button>

          <button
            type="button"
            onClick={onOpenSavedDrawer}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] sm:px-3"
          >
            <FolderOpen className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
            <span className="hidden sm:inline">저장된 계획서</span>
            <span className="inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-slate-100 px-1.5 text-[11px] font-bold tabular-nums text-slate-700">
              {savedCount}
            </span>
          </button>

          <span
            className="hidden items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 2xl:inline-flex"
            title="API 키와 계획서는 서버에 전송되지 않고 이 브라우저에만 보관됩니다"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            로컬 전용 BYOK
          </span>
        </div>
      </div>
    </header>
  );
}
