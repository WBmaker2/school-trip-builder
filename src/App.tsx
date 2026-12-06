import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bus,
  Calculator,
  CheckCircle2,
  Compass,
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
import { SchoolProfileModal } from "./components/SchoolProfileModal";
import { VenueCompareModal } from "./components/VenueCompareModal";
import { BudgetTableTab } from "./components/tabs/BudgetTableTab";
import { DispatchCheckTab } from "./components/tabs/DispatchCheckTab";
import { ParentNoticeTab } from "./components/tabs/ParentNoticeTab";
import { PlanDocumentTab } from "./components/tabs/PlanDocumentTab";
import { SafetyManualTab } from "./components/tabs/SafetyManualTab";
import { VENUE_PRESETS, type VenuePreset } from "./data/venuePresets";
import { useFieldDarkMode } from "./hooks/useFieldDarkMode";
import { useFieldTripGenerator } from "./hooks/useFieldTripGenerator";
import { usePlanHistory } from "./hooks/usePlanHistory";
import { usePwaInstall } from "./hooks/usePwaInstall";
import {
  downloadPlanJsonFile,
  parsePlanBundle,
} from "./services/planSerializer";
import {
  createSampleFieldTripPlan,
  DEFAULT_FORM_INPUT,
} from "./services/samplePlan";
import { storageManager } from "./services/storageManager";
import type {
  ActiveTab,
  ApprovalLineConfig,
  FieldTripFormInput,
  RequerySection,
  SavedPlanSnapshot,
  SchoolProfile,
  UnitPricePresets,
} from "./types/fieldTrip";

const WORKSPACE_TABS: Array<{
  id: ActiveTab;
  label: string;
  shortLabel: string;
  icon: typeof FileText;
}> = [
  { id: "plan", label: "1. 기본계획서", shortLabel: "기본계획서", icon: FileText },
  { id: "safety", label: "2. 안전 매뉴얼", shortLabel: "안전 매뉴얼", icon: ShieldCheck },
  { id: "budget", label: "3. 예산·정산표", shortLabel: "예산·정산", icon: Calculator },
  { id: "notice", label: "4. 가정통신문", shortLabel: "가정통신문", icon: Mail },
  { id: "dispatch", label: "5. 배차·현장체크", shortLabel: "배차·체크", icon: Bus },
];

export default function App() {
  const [apiKey, setApiKey] = useState<string>(() => storageManager.getApiKey());
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile | null>(() =>
    storageManager.getSchoolProfile()
  );
  const [presets, setPresets] = useState<UnitPricePresets>(() =>
    storageManager.getUnitPricePresets()
  );
  const [savedPlans, setSavedPlans] = useState<SavedPlanSnapshot[]>(() =>
    storageManager.getSavedPlans()
  );
  const [form, setForm] = useState<FieldTripFormInput>(() => {
    const savedForm = storageManager.getLastForm();
    if (savedForm) return savedForm;
    const profile = storageManager.getSchoolProfile();
    if (profile) {
      return {
        ...DEFAULT_FORM_INPUT,
        schoolName: profile.schoolName || DEFAULT_FORM_INPUT.schoolName,
        departureRegion:
          profile.departureRegion || DEFAULT_FORM_INPUT.departureRegion,
        schoolLevel: profile.schoolLevel,
        mealOption: profile.defaultMealOption,
      };
    }
    return DEFAULT_FORM_INPUT;
  });

  const { isOnline, canInstall, promptInstall } = usePwaInstall();
  const { isDark, toggleDarkMode } = useFieldDarkMode();

  const handleAutoSaved = useCallback((snapshots: SavedPlanSnapshot[]) => {
    setSavedPlans(snapshots);
  }, []);

  const {
    plan: activePlan,
    canUndo,
    canRedo,
    lastSavedAt,
    replacePlan,
    updatePlan,
    undo,
    redo,
  } = usePlanHistory({
    initialPlan: savedPlans.length > 0 ? savedPlans[0].plan : null,
    form,
    onAutoSaved: handleAutoSaved,
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>("plan");
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const tabButtonRefs = useRef<Record<ActiveTab, HTMLButtonElement | null>>({
    plan: null,
    safety: null,
    budget: null,
    notice: null,
    dispatch: null,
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

  const handleApplyPreset = useCallback(
    (preset: VenuePreset) => {
      const mergedPatch: Partial<FieldTripFormInput> = {
        ...preset.formPatch,
        ...(schoolProfile?.schoolName ? { schoolName: schoolProfile.schoolName } : {}),
        ...(schoolProfile?.departureRegion
          ? { departureRegion: schoolProfile.departureRegion }
          : {}),
      };
      handleChangeForm(mergedPatch);
      showToast(`"${preset.title}"(${preset.tag}) 추천 코스 조건을 입력란에 반영했습니다.`);
    },
    [handleChangeForm, schoolProfile, showToast]
  );

  const handleApplyComparedVenue = useCallback(
    (placeName: string) => {
      handleChangeForm({ placeName, waypoints: [] });
      showToast(`선정된 장소("${placeName}")를 기안 조건 입력란에 반영했습니다.`);
    },
    [handleChangeForm, showToast]
  );

  const handleSaveSchoolProfile = useCallback(
    (nextProfile: SchoolProfile) => {
      storageManager.setSchoolProfile(nextProfile);
      setSchoolProfile(nextProfile);
      setPresets({
        busUnitPrice: nextProfile.busUnitPrice,
        mealUnitPrice: nextProfile.mealUnitPrice,
        insuranceUnitPrice: nextProfile.insuranceUnitPrice,
        accommodationUnitPrice: nextProfile.accommodationUnitPrice,
      });
      handleChangeForm({
        schoolName: nextProfile.schoolName || form.schoolName,
        departureRegion: nextProfile.departureRegion || form.departureRegion,
        schoolLevel: nextProfile.schoolLevel,
        mealOption: nextProfile.defaultMealOption,
      });
      updatePlan((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        approvalLine: nextProfile.defaultApprovalLine,
        meta: {
          ...prev.meta,
          schoolName: nextProfile.schoolName || prev.meta.schoolName,
          departureRegion:
            nextProfile.departureRegion || prev.meta.departureRegion,
        },
      }));
      showToast("우리 학교 기본 프로필을 저장하고 현재 폼·결재선에 반영했습니다.");
    },
    [form.departureRegion, form.schoolName, handleChangeForm, showToast, updatePlan]
  );

  const handleClearSchoolProfile = useCallback(() => {
    storageManager.clearSchoolProfile();
    setSchoolProfile(null);
    showToast("저장된 우리 학교 기본 프로필을 초기화했습니다.");
  }, [showToast]);

  const handleInstallPwa = useCallback(async () => {
    const accepted = await promptInstall();
    if (accepted) {
      showToast("현장체험학습 기안서 빌더를 기기에 앱으로 설치했습니다.");
    }
  }, [promptInstall, showToast]);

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

  const handleChangeApprovalLine = useCallback(
    (mode: ApprovalLineConfig) => {
      updatePlan((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        approvalLine: mode,
      }));
    },
    [updatePlan]
  );

  const handleGenerate = useCallback(async () => {
    const generated = await generatePlan(apiKey, form, presets);
    if (generated) {
      replacePlan(generated);
      const updatedSnapshots = storageManager.savePlanSnapshot(generated, form);
      setSavedPlans(updatedSnapshots);
      setActiveTab("plan");
      showToast("3단계 조사가 완료되어 기안서와 로컬 스냅샷이 저장되었습니다.");
    }
  }, [apiKey, form, generatePlan, presets, replacePlan, showToast]);

  const handleRequerySection = useCallback(
    async (section: RequerySection) => {
      if (!activePlan) return;
      const updated = await requerySection(apiKey, form, activePlan, section, presets);
      if (updated) {
        replacePlan(updated);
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
    [activePlan, apiKey, form, presets, replacePlan, requerySection, showToast]
  );

  const handleLoadSample = useCallback(() => {
    const sample = createSampleFieldTripPlan();
    setForm(DEFAULT_FORM_INPUT);
    storageManager.setLastForm(DEFAULT_FORM_INPUT);
    replacePlan(sample);
    setActiveTab("plan");
    clearError();
    showToast("국립과천과학관 초5 샘플 기안서를 불러왔습니다. 5개 탭과 .hwpx 7종을 체험해 보세요.");
  }, [clearError, replacePlan, showToast]);

  const handleSaveCurrentSnapshot = useCallback(() => {
    if (!activePlan) return;
    const updated = storageManager.savePlanSnapshot(activePlan, form);
    setSavedPlans(updated);
    showToast("현재 계획서를 로컬 스냅샷에 저장했습니다.");
  }, [activePlan, form, showToast]);

  const handleExportJson = useCallback(() => {
    if (!activePlan) return;
    const filename = downloadPlanJsonFile(activePlan, form);
    showToast(`동학년 공유용 JSON 파일(${filename})을 내려받았습니다.`);
  }, [activePlan, form, showToast]);

  const handleImportJsonFile = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const { form: importedForm, plan: importedPlan } = parsePlanBundle(text);
        setForm(importedForm);
        storageManager.setLastForm(importedForm);
        replacePlan(importedPlan);
        const updated = storageManager.savePlanSnapshot(importedPlan, importedForm);
        setSavedPlans(updated);
        setActiveTab("plan");
        setDrawerOpen(false);
        showToast(`"${importedPlan.document.title}" JSON 파일을 안전하게 불러왔습니다.`);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : "JSON 파일을 불러오지 못했습니다."
        );
      }
    },
    [replacePlan, showToast]
  );

  const handleLoadSnapshot = useCallback(
    (snapshot: SavedPlanSnapshot) => {
      replacePlan(snapshot.plan);
      setForm(snapshot.form);
      storageManager.setLastForm(snapshot.form);
      setActiveTab("plan");
      showToast(`"${snapshot.title}" 스냅샷을 불러왔습니다.`);
    },
    [replacePlan, showToast]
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
        schoolProfileName={schoolProfile?.schoolName || undefined}
        isOnline={isOnline}
        isDark={isDark}
        canInstallPwa={canInstall}
        onToggleDarkMode={toggleDarkMode}
        onInstallPwa={handleInstallPwa}
        onOpenSchoolProfile={() => setProfileModalOpen(true)}
        onOpenApiKeyModal={() => setApiModalOpen(true)}
        onOpenSavedDrawer={() => setDrawerOpen(true)}
      />

      {/* Main Split Workspace: Left 35% Input/Control + Right 65% 5-Tab Document Editor */}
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
          onApplyPreset={handleApplyPreset}
          onOpenCompareModal={() => setCompareModalOpen(true)}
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
                canUndo={canUndo}
                canRedo={canRedo}
                lastSavedAt={lastSavedAt}
                onUndo={undo}
                onRedo={redo}
                onChangeApprovalLine={handleChangeApprovalLine}
                onRequerySection={handleRequerySection}
                onToast={showToast}
              />

              {/* Accessible 5-Tab bar */}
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
                        className={`workspace-tab inline-flex shrink-0 items-center gap-1.5 px-3 py-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1D4ED8] ${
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
                    onChangePlan={updatePlan}
                  />
                )}
                {activeTab === "safety" && (
                  <SafetyManualTab
                    plan={activePlan}
                    isOnline={isOnline}
                    onChangePlan={updatePlan}
                  />
                )}
                {activeTab === "budget" && (
                  <BudgetTableTab
                    plan={activePlan}
                    onChangePlan={updatePlan}
                    onToast={showToast}
                  />
                )}
                {activeTab === "notice" && (
                  <ParentNoticeTab
                    plan={activePlan}
                    apiKey={apiKey}
                    onChangePlan={updatePlan}
                    onOpenApiKeyModal={() => setApiModalOpen(true)}
                    onToast={showToast}
                  />
                )}
                {activeTab === "dispatch" && (
                  <DispatchCheckTab
                    plan={activePlan}
                    isDark={isDark}
                    onToggleDarkMode={toggleDarkMode}
                    onChangePlan={updatePlan}
                    onToast={showToast}
                  />
                )}
              </div>
            </>
          ) : (
            /* Empty / First-run State */
            <div className="flex min-h-[560px] flex-col items-center justify-center p-7 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#1E3A8A]">
                <FileText className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                기안 결재부터 사전답사·현장점검·정산까지 한 번에 준비하세요
              </h2>
              <p className="mt-2 max-w-lg text-xs leading-relaxed text-slate-600">
                당일 소풍부터 다중 경유지·1박 2일·2박 3일 수학여행까지, Google Maps와
                Google Search 실측 근거로 공문 기안서·사전답사 보고서·차량 안전점검표·정산서·가정통신문(
                <code className="font-mono">.hwpx</code>)을 즉시 생성합니다.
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

              {/* Popular Presets Showcase */}
              <div className="mt-8 w-full max-w-2xl text-left">
                <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Compass className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
                  <span>빠른 시작 추천 코스 (클릭 시 조건 자동 입력)</span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {[VENUE_PRESETS[0], VENUE_PRESETS[3], VENUE_PRESETS[7]].map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleApplyPreset(preset)}
                      className="rounded-lg border border-slate-200 bg-white p-3 text-left transition-colors hover:border-[#1D4ED8] hover:bg-blue-50/40"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-bold text-[#1E3A8A]">
                          {preset.schoolLevel}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                          {preset.tag}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-bold text-slate-900">
                        {preset.title}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">
                        {preset.subtitle}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      {/* Modals & Drawers */}
      <VenueCompareModal
        isOpen={compareModalOpen}
        apiKey={apiKey}
        form={form}
        presets={presets}
        onClose={() => setCompareModalOpen(false)}
        onApplySelectedVenue={handleApplyComparedVenue}
        onOpenApiKeyModal={() => setApiModalOpen(true)}
        onToast={showToast}
      />

      <SchoolProfileModal
        isOpen={profileModalOpen}
        profile={schoolProfile}
        onClose={() => setProfileModalOpen(false)}
        onSaveProfile={handleSaveSchoolProfile}
        onClearProfile={handleClearSchoolProfile}
      />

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
        onExportJson={handleExportJson}
        onImportJsonFile={handleImportJsonFile}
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
