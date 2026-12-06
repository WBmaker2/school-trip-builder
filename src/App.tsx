import { useCallback, useEffect, useRef, useState } from "react";
import {
  Calculator,
  CheckCircle2,
  FileText,
  KeyRound,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ApiKeyModal } from "./components/ApiKeyModal";
import { ExportMenu } from "./components/ExportMenu";
import { HeaderBar } from "./components/HeaderBar";
import { InputPanel } from "./components/InputPanel";
import { SavedPlansDrawer } from "./components/SavedPlansDrawer";
import { BudgetTableTab } from "./components/tabs/BudgetTableTab";
import { ParentNoticeTab } from "./components/tabs/ParentNoticeTab";
import { PlanDocumentTab } from "./components/tabs/PlanDocumentTab";
import { SafetyManualTab } from "./components/tabs/SafetyManualTab";
import { useFieldTripGenerator } from "./hooks/useFieldTripGenerator";
import {
  createSampleFieldTripPlan,
  DEFAULT_FORM_INPUT,
} from "./services/samplePlan";
import { storageManager } from "./services/storageManager";
import type {
  ActiveTab,
  FieldTripFormInput,
  FieldTripPlan,
  RequerySection,
  SavedPlanSnapshot,
  UnitPricePresets,
} from "./types/fieldTrip";

const WORKSPACE_TABS: Array<{
  id: ActiveTab;
  label: string;
  shortLabel: string;
  icon: typeof FileText;
}> = [
  { id: "plan", label: "1. 기본계획서 (기안문)", shortLabel: "기본계획서", icon: FileText },
  { id: "safety", label: "2. 코스·안전 매뉴얼", shortLabel: "안전 매뉴얼", icon: ShieldCheck },
  { id: "budget", label: "3. 실시간 예산 산출표", shortLabel: "예산 산출표", icon: Calculator },
  { id: "notice", label: "4. 가정통신문 & 알림장", shortLabel: "가정통신문", icon: Mail },
];

export default function App() {
  const [apiKey, setApiKey] = useState<string>(() => storageManager.getApiKey());
  const [presets, setPresets] = useState<UnitPricePresets>(() =>
    storageManager.getUnitPricePresets()
  );
  const [savedPlans, setSavedPlans] = useState<SavedPlanSnapshot[]>(() =>
    storageManager.getSavedPlans()
  );
  const [form, setForm] = useState<FieldTripFormInput>(
    () => storageManager.getLastForm() ?? DEFAULT_FORM_INPUT
  );
  const [activePlan, setActivePlan] = useState<FieldTripPlan | null>(() => {
    const existing = storageManager.getSavedPlans();
    return existing.length > 0 ? existing[0].plan : null;
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>("plan");
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const tabButtonRefs = useRef<Record<ActiveTab, HTMLButtonElement | null>>({
    plan: null,
    safety: null,
    budget: null,
    notice: null,
  });

  const {
    progress,
    errorMessage,
    errorCode,
    isBusy,
    clearError,
    generatePlan,
    requerySection,
  } = useFieldTripGenerator();

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3600);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const handleChangeForm = useCallback((patch: Partial<FieldTripFormInput>) => {
    setForm((prev) => {
      const next = { ...prev, ...patch };
      storageManager.setLastForm(next);
      return next;
    });
  }, []);

  const handleSaveApiKey = useCallback(
    (nextKey: string) => {
      storageManager.setApiKey(nextKey);
      setApiKey(nextKey);
      showToast(
        nextKey
          ? "API 키가 이 브라우저에 안전하게 저장되었습니다."
          : "브라우저에 저장된 API 키가 삭제되었습니다."
      );
    },
    [showToast]
  );

  const handleSavePresets = useCallback((nextPresets: UnitPricePresets) => {
    storageManager.setUnitPricePresets(nextPresets);
    setPresets(nextPresets);
  }, []);

  const handleUpdatePlan = useCallback(
    (updater: (prev: FieldTripPlan) => FieldTripPlan) => {
      setActivePlan((prev) => (prev ? updater(prev) : prev));
    },
    []
  );

  const handleGenerate = useCallback(async () => {
    const generated = await generatePlan(apiKey, form, presets);
    if (generated) {
      setActivePlan(generated);
      const updatedSnapshots = storageManager.savePlanSnapshot(generated, form);
      setSavedPlans(updatedSnapshots);
      setActiveTab("plan");
      showToast("3단계 조사가 완료되어 기안서와 로컬 스냅샷이 저장되었습니다.");
    }
  }, [apiKey, form, generatePlan, presets, showToast]);

  const handleRequerySection = useCallback(
    async (section: RequerySection) => {
      if (!activePlan) return;
      const updated = await requerySection(apiKey, form, activePlan, section, presets);
      if (updated) {
        setActivePlan(updated);
        const updatedSnapshots = storageManager.savePlanSnapshot(updated, form);
        setSavedPlans(updatedSnapshots);
        const label =
          section === "maps"
            ? "지도·안전 정보(Maps)"
            : section === "search"
              ? "최신 요금·운영 정보(Search)"
              : "공문 문안(Stage 3)";
        showToast(`${label} 재조회가 완료되었습니다.`);
      }
    },
    [activePlan, apiKey, form, presets, requerySection, showToast]
  );

  const handleLoadSample = useCallback(() => {
    const sample = createSampleFieldTripPlan();
    setForm(DEFAULT_FORM_INPUT);
    storageManager.setLastForm(DEFAULT_FORM_INPUT);
    setActivePlan(sample);
    setActiveTab("plan");
    clearError();
    showToast("국립과천과학관 초5 샘플 기안서를 불러왔습니다. 자유롭게 편집·다운로드해 보세요.");
  }, [clearError, showToast]);

  const handleSaveCurrentSnapshot = useCallback(() => {
    if (!activePlan) return;
    const updated = storageManager.savePlanSnapshot(activePlan, form);
    setSavedPlans(updated);
    showToast("현재 계획서를 로컬 스냅샷에 저장했습니다.");
  }, [activePlan, form, showToast]);

  const handleLoadSnapshot = useCallback(
    (snapshot: SavedPlanSnapshot) => {
      setActivePlan(snapshot.plan);
      setForm(snapshot.form);
      storageManager.setLastForm(snapshot.form);
      setActiveTab("plan");
      showToast(`"${snapshot.title}" 스냅샷을 불러왔습니다.`);
    },
    [showToast]
  );

  const handleDuplicateSnapshot = useCallback(
    (id: string) => {
      const updated = storageManager.duplicatePlanSnapshot(id);
      setSavedPlans(updated);
      showToast("계획서 사본을 생성했습니다.");
    },
    [showToast]
  );

  const handleDeleteSnapshot = useCallback(
    (id: string) => {
      const updated = storageManager.deletePlanSnapshot(id);
      setSavedPlans(updated);
      showToast("저장된 스냅샷을 삭제했습니다.");
    },
    [showToast]
  );

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let targetIdx: number | null = null;
    if (e.key === "ArrowRight") targetIdx = (idx + 1) % WORKSPACE_TABS.length;
    else if (e.key === "ArrowLeft")
      targetIdx = (idx - 1 + WORKSPACE_TABS.length) % WORKSPACE_TABS.length;
    else if (e.key === "Home") targetIdx = 0;
    else if (e.key === "End") targetIdx = WORKSPACE_TABS.length - 1;

    if (targetIdx !== null) {
      e.preventDefault();
      const nextTab = WORKSPACE_TABS[targetIdx].id;
      setActiveTab(nextTab);
      tabButtonRefs.current[nextTab]?.focus();
    }
  };

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-[#F4F6F9]">
      <HeaderBar
        hasApiKey={Boolean(apiKey)}
        savedCount={savedPlans.length}
        onOpenApiKeyModal={() => setApiModalOpen(true)}
        onOpenSavedDrawer={() => setDrawerOpen(true)}
      />

      {/* Main Split Workspace: Left 35% Input/Control + Right 65% 4-Tab Document Editor */}
      <main className="mx-auto grid w-full max-w-[1600px] flex-1 grid-cols-1 gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(340px,35%)_1fr] lg:items-start">
        <InputPanel
          form={form}
          hasApiKey={Boolean(apiKey)}
          isBusy={isBusy}
          progress={progress}
          errorMessage={errorMessage}
          errorCode={errorCode}
          onChangeForm={handleChangeForm}
          onGenerate={handleGenerate}
          onLoadSample={handleLoadSample}
          onOpenApiKeyModal={() => setApiModalOpen(true)}
          onDismissError={clearError}
        />

        {/* Right 65% Workspace */}
        <section
          aria-label="문서 편집 워크스페이스"
          className="print-only-full flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC] shadow-2xs"
        >
          {activePlan ? (
            <>
              <ExportMenu
                plan={activePlan}
                hasApiKey={Boolean(apiKey)}
                isBusy={isBusy}
                onRequerySection={handleRequerySection}
                onToast={showToast}
              />

              {/* Accessible 4-Tab bar */}
              <div className="no-print border-b border-slate-200 bg-white px-3 sm:px-5">
                <div
                  role="tablist"
                  aria-label="현장체험학습 문서 섹션"
                  className="flex gap-1 overflow-x-auto"
                >
                  {WORKSPACE_TABS.map((tab, idx) => {
                    const Icon = tab.icon;
                    const isSelected = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        ref={(el) => {
                          tabButtonRefs.current[tab.id] = el;
                        }}
                        type="button"
                        role="tab"
                        id={`tab-${tab.id}`}
                        aria-selected={isSelected}
                        tabIndex={isSelected ? 0 : -1}
                        onClick={() => setActiveTab(tab.id)}
                        onKeyDown={(e) => handleTabKeyDown(e, idx)}
                        className={`workspace-tab inline-flex shrink-0 items-center gap-1.5 px-3.5 py-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1D4ED8] ${
                          isSelected
                            ? "text-[#1E3A8A]"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">{tab.label}</span>
                        <span className="sm:hidden">{tab.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Tab Panel */}
              <div
                role="tabpanel"
                aria-labelledby={`tab-${activeTab}`}
                className="p-4 sm:p-6"
              >
                {activeTab === "plan" && (
                  <PlanDocumentTab
                    plan={activePlan}
                    onChangePlan={handleUpdatePlan}
                  />
                )}
                {activeTab === "safety" && (
                  <SafetyManualTab
                    plan={activePlan}
                    onChangePlan={handleUpdatePlan}
                  />
                )}
                {activeTab === "budget" && (
                  <BudgetTableTab
                    plan={activePlan}
                    onChangePlan={handleUpdatePlan}
                  />
                )}
                {activeTab === "notice" && (
                  <ParentNoticeTab
                    plan={activePlan}
                    onChangePlan={handleUpdatePlan}
                    onToast={showToast}
                  />
                )}
              </div>
            </>
          ) : (
            /* Empty / First-run State */
            <div className="flex min-h-[540px] flex-col items-center justify-center p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#1E3A8A]">
                <FileText className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                체험학습 조건을 입력하고 공문 기안서를 바로 생성하세요
              </h2>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-600">
                좌측에서 장소·학년·인원·일정을 입력하면 Google Maps로 대형버스 주차장과
                최단거리 응급실을 찾고, Google Search로 최신 입장료·휴무일을 확인해
                한컴 한글(<code className="font-mono">.hwpx</code>) 기안서까지 한 번에 완성합니다.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                {!apiKey && (
                  <button
                    type="button"
                    onClick={() => setApiModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#1D4ED8]"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    무료 Gemini API 키 설정하기
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#1E3A8A]" />
                  샘플 기안서로 먼저 체험하기 (국립과천과학관)
                </button>
              </div>

              <dl className="mt-9 grid w-full max-w-xl grid-cols-1 gap-3 text-left sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <dt className="text-xs font-bold text-slate-900">Maps · Search 근거</dt>
                  <dd className="mt-1 text-[11px] leading-relaxed text-slate-500">
                    버스 주차·응급실·단체 입장료·휴무일을 실시간 조사하고 원문 출처 링크를 함께 표기합니다.
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <dt className="text-xs font-bold text-slate-900">오차 없는 예산 산출</dt>
                  <dd className="mt-1 text-[11px] leading-relaxed text-slate-500">
                    전세버스 권장 대수, 학교지원금 차감, 1인당 수익자부담경비를 수식으로 즉시 계산합니다.
                  </dd>
                </div>
                <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                  <dt className="text-xs font-bold text-slate-900">한글(.hwpx) 직접 출력</dt>
                  <dd className="mt-1 text-[11px] leading-relaxed text-slate-500">
                    서버 없이 브라우저에서 기안서·안전표·예산표·가정통신문을 표준 .hwpx 파일로 생성합니다.
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </section>
      </main>

      {/* Modals & Drawers */}
      <ApiKeyModal
        isOpen={apiModalOpen}
        apiKey={apiKey}
        presets={presets}
        onClose={() => setApiModalOpen(false)}
        onSaveApiKey={handleSaveApiKey}
        onSavePresets={handleSavePresets}
      />

      <SavedPlansDrawer
        isOpen={drawerOpen}
        snapshots={savedPlans}
        activePlanId={activePlan?.id ?? null}
        hasActivePlan={Boolean(activePlan)}
        onClose={() => setDrawerOpen(false)}
        onSaveCurrent={handleSaveCurrentSnapshot}
        onLoadSnapshot={handleLoadSnapshot}
        onDuplicateSnapshot={handleDuplicateSnapshot}
        onDeleteSnapshot={handleDeleteSnapshot}
      />

      {/* Subtle bottom-right Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-4 left-4 right-4 z-50 flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-xl sm:bottom-5 sm:left-auto sm:right-5 sm:max-w-sm"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
