import { useEffect, useRef, useState } from "react";
import { Building2, Trash2, X } from "lucide-react";
import { DEFAULT_SCHOOL_PROFILE } from "../services/storageManager";
import type {
  ApprovalLineConfig,
  MealOption,
  SchoolLevel,
  SchoolProfile,
} from "../types/fieldTrip";

interface SchoolProfileModalProps {
  isOpen: boolean;
  profile: SchoolProfile | null;
  onClose: () => void;
  onSaveProfile: (profile: SchoolProfile) => void;
  onClearProfile: () => void;
}

const SCHOOL_LEVELS: SchoolLevel[] = ["초등학교", "중학교", "고등학교"];
const MEAL_OPTIONS: MealOption[] = ["도시락", "단체식당", "미포함"];
const APPROVAL_OPTIONS: Array<{ value: ApprovalLineConfig; label: string }> = [
  { value: "4step", label: "4칸 (담당·부장·교감·교장)" },
  { value: "3step", label: "3칸 (담당·교감·교장)" },
  { value: "none", label: "표시 안 함" },
];

export function SchoolProfileModal({
  isOpen,
  profile,
  onClose,
  onSaveProfile,
  onClearProfile,
}: SchoolProfileModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<SchoolProfile>(
    profile ?? DEFAULT_SCHOOL_PROFILE
  );

  useEffect(() => {
    setDraft(profile ?? DEFAULT_SCHOOL_PROFILE);
  }, [profile, isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    else if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      ...draft,
      schoolName: draft.schoolName.trim(),
      departureRegion: draft.departureRegion.trim(),
    });
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="school-profile-modal-title"
      onClose={onClose}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="w-[min(94vw,540px)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#1E3A8A]">
              <Building2 className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <h1
              id="school-profile-modal-title"
              className="text-base font-bold text-slate-900"
            >
              우리 학교 기본 프로필 설정
            </h1>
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

        <form
          onSubmit={handleSubmit}
          className="max-h-[78dvh] space-y-4 overflow-y-auto p-5"
        >
          <p className="rounded-lg border border-blue-200/80 bg-blue-50/60 p-3 text-xs leading-relaxed text-blue-950">
            학교명, 출발 지역, 기본 결재선과 자주 쓰는 버스·식사·보험 단가를 한 번 저장해 두면
            새 기안서 작성이나 추천 코스 프리셋을 적용할 때 자동으로 채워집니다.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-school-name"
                className="block text-xs font-semibold text-slate-700"
              >
                우리 학교명
              </label>
              <input
                id="profile-school-name"
                type="text"
                autoFocus
                value={draft.schoolName}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, schoolName: e.target.value }))
                }
                placeholder="예: 한빛초등학교"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-departure-region"
                className="block text-xs font-semibold text-slate-700"
              >
                기본 출발 지역 (시·군·구)
              </label>
              <input
                id="profile-departure-region"
                type="text"
                value={draft.departureRegion}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, departureRegion: e.target.value }))
                }
                placeholder="예: 경기도 성남시 분당구"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label
                htmlFor="profile-school-level"
                className="block text-xs font-semibold text-slate-700"
              >
                기본 학교급
              </label>
              <select
                id="profile-school-level"
                value={draft.schoolLevel}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    schoolLevel: e.target.value as SchoolLevel,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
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
                htmlFor="profile-meal-option"
                className="block text-xs font-semibold text-slate-700"
              >
                기본 식사 방식
              </label>
              <select
                id="profile-meal-option"
                value={draft.defaultMealOption}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    defaultMealOption: e.target.value as MealOption,
                  }))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {MEAL_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-approval-line"
              className="block text-xs font-semibold text-slate-700"
            >
              기본 공문 결재란 형식 (.hwpx)
            </label>
            <select
              id="profile-approval-line"
              value={draft.defaultApprovalLine}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  defaultApprovalLine: e.target.value as ApprovalLineConfig,
                }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
            >
              {APPROVAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Default unit prices */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="text-xs font-bold text-slate-800">
              우리 학교 기본 예산 단가 (원)
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600">
                  전세버스 1대 일당
                </label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={draft.busUnitPrice}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      busUnitPrice: Math.max(0, parseInt(e.target.value, 10) || 0),
                    }))
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right text-xs tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600">
                  단체 식사 1식 단가
                </label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={draft.mealUnitPrice}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      mealUnitPrice: Math.max(0, parseInt(e.target.value, 10) || 0),
                    }))
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right text-xs tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600">
                  여행자보험 1인 일당
                </label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={draft.insuranceUnitPrice}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      insuranceUnitPrice: Math.max(0, parseInt(e.target.value, 10) || 0),
                    }))
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right text-xs tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600">
                  숙박형 1인 1박 단가
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  value={draft.accommodationUnitPrice}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      accommodationUnitPrice: Math.max(
                        0,
                        parseInt(e.target.value, 10) || 0
                      ),
                    }))
                  }
                  className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right text-xs tabular-nums text-slate-900"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => {
                onClearProfile();
                onClose();
              }}
              disabled={!profile}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              프로필 초기화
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
                className="rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1D4ED8]"
              >
                프로필 저장·적용
              </button>
            </div>
          </div>
        </form>
      </div>
    </dialog>
  );
}
