import { useMemo } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronDown,
  Compass,
  FileText,
  Loader2,
  MapPin,
  Plus,
  Scale,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
} from "lucide-react";
import { VENUE_PRESETS, type VenuePreset } from "../data/venuePresets";
import { calculateRecommendedBuses } from "../services/budgetCalculator";
import { checkFormPii, sanitizeTextPii } from "../services/piiSanitizer";
import {
  getTripDays,
  type FieldTripFormInput,
  type MealOption,
  type SchoolLevel,
  type StageProgress,
  type TripDuration,
  type WaypointInput,
} from "../types/fieldTrip";

interface InputPanelProps {
  form: FieldTripFormInput;
  hasApiKey: boolean;
  isBusy: boolean;
  progress: StageProgress;
  errorMessage: string | null;
  errorCode: string | null;
  onChangeForm: (patch: Partial<FieldTripFormInput>) => void;
  onGenerate: () => void;
  onLoadSample: () => void;
  onApplyPreset: (preset: VenuePreset) => void;
  onOpenCompareModal: () => void;
  onOpenApiKeyModal: () => void;
  onDismissError: () => void;
}

const SCHOOL_LEVELS: SchoolLevel[] = ["초등학교", "중학교", "고등학교"];
const MEAL_OPTIONS: MealOption[] = ["도시락", "단체식당", "미포함"];
const TRIP_DURATIONS: TripDuration[] = ["당일", "1박 2일", "2박 3일"];

export function InputPanel({
  form,
  hasApiKey,
  isBusy,
  progress,
  errorMessage,
  errorCode,
  onChangeForm,
  onGenerate,
  onLoadSample,
  onApplyPreset,
  onOpenCompareModal,
  onOpenApiKeyModal,
  onDismissError,
}: InputPanelProps) {
  const piiCheck = useMemo(() => checkFormPii(form), [form]);
  const recommendedBuses = calculateRecommendedBuses(
    form.studentCount,
    form.teacherCount
  );
  const tripDuration = form.tripDuration ?? "당일";
  const tripDays = getTripDays(tripDuration);
  const waypoints = form.waypoints ?? [];

  const filteredPresets = useMemo(
    () => VENUE_PRESETS.filter((p) => p.schoolLevel === form.schoolLevel),
    [form.schoolLevel]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (piiCheck.hasViolation || isBusy) return;
    if (!hasApiKey) {
      onOpenApiKeyModal();
      return;
    }
    onGenerate();
  };

  const handleAutoSanitize = () => {
    onChangeForm({
      schoolName: sanitizeTextPii(form.schoolName),
      placeName: sanitizeTextPii(form.placeName),
      departureRegion: sanitizeTextPii(form.departureRegion),
      specialNotes: sanitizeTextPii(form.specialNotes),
      waypoints: waypoints.map((wp) => ({
        ...wp,
        placeName: sanitizeTextPii(wp.placeName),
      })),
      accommodation: form.accommodation
        ? {
            ...form.accommodation,
            name: sanitizeTextPii(form.accommodation.name),
          }
        : undefined,
    });
  };

  const handleDurationChange = (nextDuration: TripDuration) => {
    const nextDays = getTripDays(nextDuration);
    onChangeForm({
      tripDuration: nextDuration,
      waypoints: waypoints.map((w) => ({
        ...w,
        day: Math.min(w.day, nextDays),
      })),
      accommodation:
        nextDays > 1
          ? form.accommodation ?? { name: "", unitPricePerNight: 55000 }
          : undefined,
      mealOption: nextDays > 1 && form.mealOption === "도시락" ? "단체식당" : form.mealOption,
    });
  };

  const handleAddWaypoint = () => {
    if (waypoints.length >= 3) return;
    const nextDay = tripDays > 1 ? Math.min(tripDays, waypoints.length + 1) : 1;
    const next: WaypointInput = {
      id: `wp-${Date.now()}`,
      day: nextDay,
      placeName: "",
    };
    onChangeForm({ waypoints: [...waypoints, next] });
  };

  const handleUpdateWaypoint = (id: string, patch: Partial<WaypointInput>) => {
    onChangeForm({
      waypoints: waypoints.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    });
  };

  const handleRemoveWaypoint = (id: string) => {
    onChangeForm({
      waypoints: waypoints.filter((w) => w.id !== id),
    });
  };

  const showStepper =
    isBusy ||
    progress.stage1Status !== "idle" ||
    progress.stage2Status !== "idle" ||
    progress.stage3Status !== "idle";

  return (
    <aside className="no-print flex flex-col gap-4">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2 className="text-sm font-bold text-slate-900">체험학습 기본 조건</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="open-venue-compare-btn"
              onClick={onOpenCompareModal}
              disabled={isBusy}
              className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50/70 px-2 py-1 text-[11px] font-bold text-[#1E3A8A] transition-colors hover:bg-blue-100 disabled:opacity-40"
            >
              <Scale className="h-3 w-3" aria-hidden="true" />
              후보지 비교
            </button>
            <button
              type="button"
              onClick={onLoadSample}
              disabled={isBusy}
              className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E3A8A] hover:underline disabled:opacity-40"
            >
              샘플 불러오기
            </button>
          </div>
        </div>

        {/* School-level quick presets */}
        <details className="group mb-4 rounded-lg border border-blue-100 bg-blue-50/40">
          <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-xs font-semibold text-[#1E3A8A]">
            <span className="inline-flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              {form.schoolLevel} 추천 코스 프리셋 ({filteredPresets.length}종)
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-blue-500 transition-transform group-open:rotate-180" />
          </summary>
          <div className="space-y-1.5 border-t border-blue-100 p-2.5">
            {filteredPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset)}
                className="flex w-full items-center justify-between gap-2 rounded-md border border-slate-200/80 bg-white px-2.5 py-2 text-left transition-colors hover:border-[#1D4ED8] hover:bg-blue-50/40"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-slate-900">
                    {preset.title}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {preset.subtitle}
                  </p>
                </div>
                <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                  {preset.tag}
                </span>
              </button>
            ))}
          </div>
        </details>

        <div className="space-y-3.5">
          {/* Trip Duration Selector (당일 / 1박 2일 / 2박 3일) */}
          <div>
            <span className="block text-xs font-semibold text-slate-700">
              일정 유형
            </span>
            <div className="mt-1 grid grid-cols-3 gap-1.5">
              {TRIP_DURATIONS.map((dur) => (
                <button
                  key={dur}
                  type="button"
                  onClick={() => handleDurationChange(dur)}
                  className={`rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors ${
                    tripDuration === dur
                      ? "border-[#1D4ED8] bg-[#1E3A8A] text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {dur}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Place & Multi-Waypoints */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="input-place-name"
                className="block text-xs font-semibold text-slate-700"
              >
                {waypoints.length > 0 ? "1코스 대표 체험학습 장소" : "체험학습 장소명"}{" "}
                <span className="text-red-600">*</span>
              </label>
              {waypoints.length < 3 && (
                <button
                  type="button"
                  onClick={handleAddWaypoint}
                  className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#1D4ED8] hover:text-[#1E3A8A]"
                >
                  <Plus className="h-3 w-3" />
                  경유지 추가 ({waypoints.length + 1}/4)
                </button>
              )}
            </div>
            <input
              id="input-place-name"
              type="text"
              required
              value={form.placeName}
              onChange={(e) => onChangeForm({ placeName: e.target.value })}
              placeholder="예: 국립과천과학관, 한국민속촌, 경복궁"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />

            {waypoints.length > 0 && (
              <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
                {waypoints.map((wp, idx) => (
                  <div key={wp.id} className="flex items-center gap-1.5">
                    {tripDays > 1 ? (
                      <select
                        aria-label={`경유지 ${idx + 2} 일차`}
                        value={wp.day}
                        onChange={(e) =>
                          handleUpdateWaypoint(wp.id, {
                            day: Number(e.target.value) || 1,
                          })
                        }
                        className="w-18 shrink-0 rounded-md border border-slate-300 bg-white px-1.5 py-1.5 text-xs font-medium text-slate-700"
                      >
                        {Array.from({ length: tripDays }, (_, d) => d + 1).map((d) => (
                          <option key={d} value={d}>
                            {d}일차
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="w-12 shrink-0 text-center text-[11px] font-semibold text-slate-500">
                        {idx + 2}코스
                      </span>
                    )}
                    <input
                      type="text"
                      aria-label={`추가 경유지 ${idx + 2}`}
                      value={wp.placeName}
                      onChange={(e) =>
                        handleUpdateWaypoint(wp.id, { placeName: e.target.value })
                      }
                      placeholder={`추가 방문 장소 ${idx + 2} (예: 국립민속박물관)`}
                      className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveWaypoint(wp.id)}
                      aria-label={`경유지 ${idx + 2} 삭제`}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
                <p className="text-[10px] text-slate-500">
                  다중 경유지는 1회 통합 Maps/Search 질의로 묶어 무료 할당량을 절약합니다.
                </p>
              </div>
            )}
          </div>

          {/* Overnight Accommodation Fields */}
          {tripDays > 1 && (
            <div className="rounded-lg border border-indigo-200 bg-indigo-50/40 p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-950">
                <Building2 className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
                <span>숙박형 정보 ({tripDays - 1}박)</span>
              </div>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_115px]">
                <input
                  type="text"
                  aria-label="숙소명"
                  value={form.accommodation?.name ?? ""}
                  onChange={(e) =>
                    onChangeForm({
                      accommodation: {
                        name: e.target.value,
                        unitPricePerNight: form.accommodation?.unitPricePerNight ?? 55000,
                      },
                    })
                  }
                  placeholder="숙소명 (예: 경주 보문관광단지 리조트)"
                  className="rounded-md border border-indigo-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                />
                <input
                  type="number"
                  min={0}
                  step={5000}
                  aria-label="1인 1박 예상 단가"
                  value={form.accommodation?.unitPricePerNight ?? 55000}
                  onChange={(e) =>
                    onChangeForm({
                      accommodation: {
                        name: form.accommodation?.name ?? "",
                        unitPricePerNight: Math.max(0, parseInt(e.target.value, 10) || 0),
                      },
                    })
                  }
                  placeholder="1박 단가"
                  className="rounded-md border border-indigo-200 bg-white px-2 py-1.5 text-right text-xs tabular-nums text-slate-900"
                />
              </div>
            </div>
          )}

          {/* Region & School Name */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="input-departure-region"
                className="block text-xs font-semibold text-slate-700"
              >
                출발 지역 (시·군·구) <span className="text-red-600">*</span>
              </label>
              <input
                id="input-departure-region"
                type="text"
                required
                value={form.departureRegion}
                onChange={(e) => onChangeForm({ departureRegion: e.target.value })}
                placeholder="예: 경기도 성남시 분당구"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label
                htmlFor="input-school-name"
                className="block text-xs font-semibold text-slate-700"
              >
                학교명 <span className="font-normal text-slate-400">(선택)</span>
              </label>
              <input
                id="input-school-name"
                type="text"
                value={form.schoolName}
                onChange={(e) => onChangeForm({ schoolName: e.target.value })}
                placeholder="예: 한빛초등학교"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>
          </div>

          {/* School Level & Grade */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="input-school-level"
                className="block text-xs font-semibold text-slate-700"
              >
                학교급
              </label>
              <select
                id="input-school-level"
                value={form.schoolLevel}
                onChange={(e) =>
                  onChangeForm({ schoolLevel: e.target.value as SchoolLevel })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              >
                {SCHOOL_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="input-grade"
                className="block text-xs font-semibold text-slate-700"
              >
                대상 학년 <span className="text-red-600">*</span>
              </label>
              <input
                id="input-grade"
                type="text"
                required
                value={form.grade}
                onChange={(e) => onChangeForm({ grade: e.target.value })}
                placeholder="예: 5학년"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>
          </div>

          {/* Headcount */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="input-student-count"
                className="block text-xs font-semibold text-slate-700"
              >
                학생 수 (명)
              </label>
              <input
                id="input-student-count"
                type="number"
                min={1}
                max={2000}
                required
                value={form.studentCount}
                onChange={(e) =>
                  onChangeForm({
                    studentCount: Math.max(1, parseInt(e.target.value, 10) || 1),
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-right text-sm tabular-nums text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>
            <div>
              <label
                htmlFor="input-teacher-count"
                className="block text-xs font-semibold text-slate-700"
              >
                인솔교사 수 (명)
              </label>
              <input
                id="input-teacher-count"
                type="number"
                min={1}
                max={200}
                required
                value={form.teacherCount}
                onChange={(e) =>
                  onChangeForm({
                    teacherCount: Math.max(1, parseInt(e.target.value, 10) || 1),
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-right text-sm tabular-nums text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>
          </div>
          <p className="text-[11px] tabular-nums text-slate-500">
            총 인원{" "}
            <strong className="text-slate-700">
              {form.studentCount + form.teacherCount}명
            </strong>{" "}
            · 권장 전세버스{" "}
            <strong className="text-[#1E3A8A]">{recommendedBuses}대</strong> (45인승,
            차량당 40명 안전 기준)
          </p>

          {/* Date & Time */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="input-trip-date"
                className="block text-xs font-semibold text-slate-700"
              >
                출발 날짜
              </label>
              <input
                id="input-trip-date"
                type="date"
                required
                value={form.tripDate}
                onChange={(e) => onChangeForm({ tripDate: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs tabular-nums text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>
            <div>
              <label
                htmlFor="input-start-time"
                className="block text-xs font-semibold text-slate-700"
              >
                출발 시각
              </label>
              <input
                id="input-start-time"
                type="time"
                required
                value={form.startTime}
                onChange={(e) => onChangeForm({ startTime: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs tabular-nums text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>
            <div>
              <label
                htmlFor="input-end-time"
                className="block text-xs font-semibold text-slate-700"
              >
                귀교 시각
              </label>
              <input
                id="input-end-time"
                type="time"
                required
                value={form.endTime}
                onChange={(e) => onChangeForm({ endTime: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs tabular-nums text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>
          </div>

          {/* Accordion: Advanced options */}
          <details className="group rounded-lg border border-slate-200 bg-slate-50/70">
            <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-slate-700">
              <span>세부 옵션 (식사 · 버스 · 추론 강도 · 좌표)</span>
              <ChevronDown className="h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" />
            </summary>
            <div className="space-y-3.5 border-t border-slate-200/80 px-3.5 py-3.5">
              <div>
                <span className="block text-xs font-semibold text-slate-700">
                  식사 방식
                </span>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {MEAL_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onChangeForm({ mealOption: opt })}
                      className={`rounded-md border px-2 py-1.5 text-xs font-medium transition-colors ${
                        form.mealOption === opt
                          ? "border-[#1D4ED8] bg-[#1E3A8A] text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="input-bus-override"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    전세버스 대수 지정
                  </label>
                  <input
                    id="input-bus-override"
                    type="number"
                    min={0}
                    max={50}
                    value={form.busCountOverride ?? ""}
                    onChange={(e) => {
                      const v = e.target.value.trim();
                      onChangeForm({
                        busCountOverride: v ? Math.max(1, parseInt(v, 10) || 1) : null,
                      });
                    }}
                    placeholder={`자동(${recommendedBuses}대)`}
                    className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right text-xs tabular-nums text-slate-900"
                  />
                </div>
                <div className="flex items-end pb-1">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.includeInsurance}
                      onChange={(e) =>
                        onChangeForm({ includeInsurance: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-slate-300 accent-[#1E3A8A]"
                    />
                    여행자보험 포함
                  </label>
                </div>
              </div>

              <div className="rounded-md border border-slate-200 bg-white p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      AI 추론 강도 (Stage 3)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {form.deepSafetyReview
                        ? "정밀 안전검토 (high): 응급·동선·우천·숙박 심층 작성"
                        : "빠른 초안 (medium): 표준 공문서 빠른 생성"}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.deepSafetyReview}
                    onClick={() =>
                      onChangeForm({ deepSafetyReview: !form.deepSafetyReview })
                    }
                    className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                      form.deepSafetyReview ? "bg-[#1E3A8A]" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                        form.deepSafetyReview ? "translate-x-5" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700">
                  장소 위도·경도 보조 입력{" "}
                  <span className="font-normal text-slate-400">(선택, Maps 정확도 향상)</span>
                </span>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="any"
                    placeholder="위도 (예: 37.4384)"
                    value={form.coords?.lat ?? ""}
                    onChange={(e) => {
                      const val = e.target.value.trim();
                      if (!val && !form.coords?.lng) {
                        onChangeForm({ coords: undefined });
                      } else {
                        onChangeForm({
                          coords: {
                            lat: parseFloat(val) || 0,
                            lng: form.coords?.lng ?? 0,
                          },
                        });
                      }
                    }}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs tabular-nums text-slate-900"
                  />
                  <input
                    type="number"
                    step="any"
                    placeholder="경도 (예: 127.0056)"
                    value={form.coords?.lng ?? ""}
                    onChange={(e) => {
                      const val = e.target.value.trim();
                      if (!val && !form.coords?.lat) {
                        onChangeForm({ coords: undefined });
                      } else {
                        onChangeForm({
                          coords: {
                            lat: form.coords?.lat ?? 0,
                            lng: parseFloat(val) || 0,
                          },
                        });
                      }
                    }}
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs tabular-nums text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="input-special-notes"
                  className="block text-xs font-semibold text-slate-700"
                >
                  특이사항 · 요청 메모
                </label>
                <textarea
                  id="input-special-notes"
                  rows={2}
                  value={form.specialNotes}
                  onChange={(e) => onChangeForm({ specialNotes: e.target.value })}
                  placeholder="예: 우천 시 실내 동선 우선, 학년 교육과정 연계 포인트 (실명·전화번호 입력 금지)"
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                />
              </div>
            </div>
          </details>

          {/* PII Protection Alert Banner */}
          {piiCheck.hasViolation ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900"
            >
              <div className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <div className="flex-1 space-y-1">
                  <p className="font-bold">개인정보 감지 — API 전송이 자동 차단되었습니다</p>
                  <ul className="list-disc space-y-0.5 pl-4 text-[11px] text-red-800">
                    {piiCheck.violations.map((v, i) => (
                      <li key={`${v.field}-${i}`}>{v.message}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={handleAutoSanitize}
                    className="mt-1.5 inline-flex items-center rounded bg-red-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-800"
                  >
                    전화번호·주민번호 자동 제거
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-slate-500">
              개인정보 보호 필터 활성: 학생·교사 실명, 전화번호, 주민번호 입력 시 전송 전 자동 차단됩니다.
            </p>
          )}

          {/* Submit button */}
          <button
            type="submit"
            disabled={isBusy || piiCheck.hasViolation}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isBusy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>기안서 생성 중...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>
                  {hasApiKey
                    ? "기안서 자동 생성 (Maps + Search)"
                    : "API 키 설정 후 기안서 생성"}
                </span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* 3-Stage Realtime Stepper */}
      {showStepper && (
        <section
          aria-label="3단계 생성 진행 상태"
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800">
              Gemini 3.5 Flash-Lite 3단계 파이프라인
            </h3>
            {progress.usedSequentialFallback && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                429 순차 폴백 전환
              </span>
            )}
          </div>
          <ol className="space-y-2.5">
            <StepRow
              icon={<MapPin className="h-3.5 w-3.5" />}
              label="1. 지도·안전 조사 (Google Maps)"
              status={progress.stage1Status}
              durationMs={progress.stage1Ms}
            />
            <StepRow
              icon={<Search className="h-3.5 w-3.5" />}
              label="2. 최신 요금·운영 조사 (Google Search)"
              status={progress.stage2Status}
              durationMs={progress.stage2Ms}
            />
            <StepRow
              icon={<FileText className="h-3.5 w-3.5" />}
              label={`3. 공문·안전·예산 종합 (${form.deepSafetyReview ? "high" : "medium"})`}
              status={progress.stage3Status}
              durationMs={progress.stage3Ms}
            />
          </ol>
        </section>
      )}

      {/* Error Box */}
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <div className="flex-1">
              <p className="font-bold">생성을 완료하지 못했습니다</p>
              <p className="mt-1 leading-relaxed text-red-800">{errorMessage}</p>
              <p className="mt-1.5 text-[11px] text-red-700/80">
                입력하신 조건과 기존에 저장된 계획서는 안전하게 유지됩니다.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {errorCode === "INVALID_KEY" && (
                  <button
                    type="button"
                    onClick={onOpenApiKeyModal}
                    className="rounded-md bg-red-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-800"
                  >
                    API 키 다시 설정
                  </button>
                )}
                <button
                  type="button"
                  onClick={onDismissError}
                  className="rounded-md border border-red-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-800 hover:bg-red-100"
                >
                  닫기
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

function StepRow({
  icon,
  label,
  status,
  durationMs,
}: {
  icon: React.ReactNode;
  label: string;
  status: "idle" | "running" | "done" | "error";
  durationMs?: number;
}) {
  return (
    <li className="flex items-center justify-between gap-2 text-xs">
      <div className="flex items-center gap-2">
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full ${
            status === "done"
              ? "bg-emerald-100 text-emerald-700"
              : status === "running"
                ? "bg-blue-100 text-[#1D4ED8]"
                : status === "error"
                  ? "bg-red-100 text-red-700"
                  : "bg-slate-100 text-slate-400"
          }`}
        >
          {status === "running" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : status === "done" ? (
            <CheckCircle2 className="h-3.5 w-3.5" />
          ) : (
            icon
          )}
        </span>
        <span
          className={
            status === "running"
              ? "font-semibold text-[#1E3A8A]"
              : status === "done"
                ? "font-medium text-slate-800"
                : status === "error"
                  ? "font-semibold text-red-700"
                  : "text-slate-400"
          }
        >
          {label}
        </span>
      </div>
      {typeof durationMs === "number" && durationMs > 0 && (
        <span className="text-[11px] tabular-nums text-slate-400">
          {(durationMs / 1000).toFixed(1)}초
        </span>
      )}
    </li>
  );
}
