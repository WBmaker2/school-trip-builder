import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
import { GEMINI_MODEL, testApiKeyConnection } from "../services/geminiClient";
import type { UnitPricePresets } from "../types/fieldTrip";

interface ApiKeyModalProps {
  isOpen: boolean;
  apiKey: string;
  presets: UnitPricePresets;
  onClose: () => void;
  onSaveApiKey: (key: string) => void;
  onSavePresets: (presets: UnitPricePresets) => void;
}

export function ApiKeyModal({
  isOpen,
  apiKey,
  presets,
  onClose,
  onSaveApiKey,
  onSavePresets,
}: ApiKeyModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draftKey, setDraftKey] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<
    | { ok: true; message: string }
    | { ok: false; message: string }
    | null
  >(null);

  const [draftPresets, setDraftPresets] = useState<UnitPricePresets>(presets);

  useEffect(() => {
    setDraftKey(apiKey);
    setDraftPresets(presets);
    setTestResult(null);
  }, [apiKey, presets, isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Safari fallback for closedby="any" (Modern Web Guidance)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };
    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  const handleTest = async () => {
    const keyToTest = draftKey.trim();
    if (!keyToTest) {
      setTestResult({ ok: false, message: "먼저 API 키를 입력해 주세요." });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const res = await testApiKeyConnection(keyToTest);
      setTestResult({
        ok: true,
        message: `${res.model} 연결 성공 (응답 ${res.latencyMs}ms)`,
      });
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : "연결 테스트에 실패했습니다.",
      });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveApiKey(draftKey.trim());
    onSavePresets(draftPresets);
    onClose();
  };

  const handleDeleteKey = () => {
    setDraftKey("");
    onSaveApiKey("");
    setTestResult({ ok: true, message: "브라우저에 저장된 API 키를 삭제했습니다." });
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="api-key-modal-title"
      onClose={onClose}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="w-[min(94vw,540px)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#1E3A8A]">
              <KeyRound className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <h1 id="api-key-modal-title" className="text-base font-bold text-slate-900">
              Google AI Studio API 키 설정
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="max-h-[78dvh] space-y-5 overflow-y-auto p-5">
          {/* Privacy notice */}
          <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3.5 text-xs leading-relaxed text-blue-950">
            <p className="font-semibold">브라우저 로컬 전용(BYOK) 안내</p>
            <p className="mt-1 text-blue-900/90">
              입력하신 API 키는 현재 브라우저의 <code className="rounded bg-blue-100 px-1 py-0.5 font-mono text-[11px]">localStorage</code>에만 저장되며,
              별도 중계 서버 없이 브라우저에서 Google Gemini API(<code className="font-mono text-[11px]">{GEMINI_MODEL}</code>)로 직접 호출합니다.
              공용 PC(교무실 공용 컴퓨터 등)에서는 작업 후 아래 <strong>[키 삭제]</strong>를 눌러 주세요.
            </p>
          </div>

          {/* 3-step guide */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs font-semibold text-slate-800">
              무료 API 키 발급 3단계 (카드 등록 불필요)
            </p>
            <ol className="mt-2 space-y-1.5 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-700">
                  1
                </span>
                <span>
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-semibold text-[#1D4ED8] underline underline-offset-2 hover:text-[#1E3A8A]"
                  >
                    Google AI Studio API 키 페이지
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                  에 Google 계정으로 로그인합니다.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-700">
                  2
                </span>
                <span>
                  <strong>Create API key</strong> 버튼을 눌러 무료 프로젝트의 API 키를 생성합니다.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-700">
                  3
                </span>
                <span>
                  복사한 키(<code className="rounded bg-slate-200 px-1 py-0.5 font-mono text-[11px]">AIza...</code>)를 아래 입력란에 붙여넣고 <strong>연결 테스트</strong>를 눌러 확인합니다.
                </span>
              </li>
            </ol>
          </div>

          {/* Key input */}
          <div>
            <label
              htmlFor="gemini-api-key-input"
              className="block text-xs font-semibold text-slate-800"
            >
              Gemini API 키
            </label>
            <div className="mt-1.5 flex gap-2">
              <div className="relative flex-1">
                <input
                  id="gemini-api-key-input"
                  type={showKey ? "text" : "password"}
                  value={draftKey}
                  onChange={(e) => setDraftKey(e.target.value)}
                  placeholder="AIzaSy..."
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-9 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? "API 키 숨기기" : "API 키 표시"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <button
                type="button"
                onClick={handleTest}
                disabled={testing}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                {testing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                연결 테스트
              </button>
            </div>

            {testResult && (
              <div
                role="status"
                className={`mt-2.5 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                  testResult.ok
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-red-200 bg-red-50 text-red-800"
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}
          </div>

          {/* Default unit price presets */}
          <details className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <summary className="cursor-pointer select-none text-xs font-semibold text-slate-700">
              예산 기본 단가 프리셋 설정 (선택)
            </summary>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600">
                  전세버스 1대 단가(원)
                </label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={draftPresets.busUnitPrice}
                  onChange={(e) =>
                    setDraftPresets((prev) => ({
                      ...prev,
                      busUnitPrice: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right text-xs tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600">
                  단체 중식 기본 단가(원)
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={draftPresets.mealUnitPrice}
                  onChange={(e) =>
                    setDraftPresets((prev) => ({
                      ...prev,
                      mealUnitPrice: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right text-xs tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600">
                  여행자보험 1인 단가(원)
                </label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={draftPresets.insuranceUnitPrice}
                  onChange={(e) =>
                    setDraftPresets((prev) => ({
                      ...prev,
                      insuranceUnitPrice: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right text-xs tabular-nums text-slate-900"
                />
              </div>
            </div>
          </details>

          {/* Footer actions */}
          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={handleDeleteKey}
              disabled={!apiKey && !draftKey}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              저장된 키 삭제
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                취소
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#1D4ED8]"
              >
                저장하기
              </button>
            </div>
          </div>
        </form>
      </div>
    </dialog>
  );
}
