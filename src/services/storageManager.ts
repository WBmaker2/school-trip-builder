import {
  getTripDays,
  type FieldTripFormInput,
  type FieldTripPlan,
  type SavedPlanSnapshot,
  type SchoolProfile,
  type UnitPricePresets,
} from "../types/fieldTrip";
import { DEFAULT_UNIT_PRICE_PRESETS } from "./budgetCalculator";
import { generateDefaultBusAssignments } from "./busAssignment";

const STORAGE_KEYS = {
  API_KEY: "stb_gemini_api_key_v1",
  SAVED_PLANS: "stb_saved_plans_v1",
  UNIT_PRESETS: "stb_unit_price_presets_v1",
  LAST_FORM: "stb_last_form_v1",
  SCHOOL_PROFILE: "stb_school_profile_v1",
} as const;

export const DEFAULT_SCHOOL_PROFILE: SchoolProfile = {
  schoolName: "",
  departureRegion: "",
  schoolLevel: "초등학교",
  defaultApprovalLine: "4step",
  defaultMealOption: "도시락",
  busUnitPrice: DEFAULT_UNIT_PRICE_PRESETS.busUnitPrice,
  mealUnitPrice: DEFAULT_UNIT_PRICE_PRESETS.mealUnitPrice,
  insuranceUnitPrice: DEFAULT_UNIT_PRICE_PRESETS.insuranceUnitPrice,
  accommodationUnitPrice: DEFAULT_UNIT_PRICE_PRESETS.accommodationUnitPrice ?? 55000,
};

const MAX_SAVED_PLANS = 10;

function isBrowserStorageAvailable(): boolean {
  try {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  } catch {
    return false;
  }
}

/**
 * Backward-compatible normalizer for v1.0 -> v1.4 FieldTripFormInput objects.
 */
export function normalizeFormInput(raw: FieldTripFormInput): FieldTripFormInput {
  return {
    ...raw,
    tripDuration: raw.tripDuration ?? "당일",
    waypoints: Array.isArray(raw.waypoints) ? raw.waypoints : [],
    accommodation: raw.accommodation,
  };
}

/**
 * Backward-compatible normalizer for v1.0 -> v1.4 FieldTripPlan objects.
 */
export function normalizeFieldTripPlan(raw: FieldTripPlan): FieldTripPlan {
  const tripDuration = raw.meta.tripDuration ?? "당일";
  const tripDays = raw.meta.tripDays ?? getTripDays(tripDuration);
  const busCount = Math.max(1, raw.meta.busCount || 1);

  const normalizedBusAssignments =
    Array.isArray(raw.busAssignments) && raw.busAssignments.length > 0
      ? raw.busAssignments
      : generateDefaultBusAssignments(
          raw.meta.studentCount,
          raw.meta.teacherCount,
          busCount,
          raw.meta.grade
        );

  return {
    ...raw,
    approvalLine: raw.approvalLine ?? "4step",
    autoSyncNoticeBudget: raw.autoSyncNoticeBudget ?? true,
    meta: {
      ...raw.meta,
      tripDuration,
      tripDays,
      waypoints: Array.isArray(raw.meta.waypoints) ? raw.meta.waypoints : [],
    },
    schedule: (raw.schedule ?? []).map((item) => ({
      ...item,
      day: item.day ?? 1,
    })),
    busAssignments: normalizedBusAssignments,
  };
}

export const storageManager = {
  getApiKey(): string {
    if (!isBrowserStorageAvailable()) return "";
    return window.localStorage.getItem(STORAGE_KEYS.API_KEY)?.trim() ?? "";
  },

  setApiKey(apiKey: string): void {
    if (!isBrowserStorageAvailable()) return;
    const trimmed = apiKey.trim();
    if (!trimmed) {
      window.localStorage.removeItem(STORAGE_KEYS.API_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEYS.API_KEY, trimmed);
    }
  },

  clearApiKey(): void {
    if (!isBrowserStorageAvailable()) return;
    window.localStorage.removeItem(STORAGE_KEYS.API_KEY);
  },

  getUnitPricePresets(): UnitPricePresets {
    if (!isBrowserStorageAvailable()) return DEFAULT_UNIT_PRICE_PRESETS;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.UNIT_PRESETS);
      if (!raw) return DEFAULT_UNIT_PRICE_PRESETS;
      const parsed = JSON.parse(raw) as Partial<UnitPricePresets>;
      return {
        busUnitPrice:
          typeof parsed.busUnitPrice === "number" && parsed.busUnitPrice >= 0
            ? parsed.busUnitPrice
            : DEFAULT_UNIT_PRICE_PRESETS.busUnitPrice,
        mealUnitPrice:
          typeof parsed.mealUnitPrice === "number" && parsed.mealUnitPrice >= 0
            ? parsed.mealUnitPrice
            : DEFAULT_UNIT_PRICE_PRESETS.mealUnitPrice,
        insuranceUnitPrice:
          typeof parsed.insuranceUnitPrice === "number" && parsed.insuranceUnitPrice >= 0
            ? parsed.insuranceUnitPrice
            : DEFAULT_UNIT_PRICE_PRESETS.insuranceUnitPrice,
        accommodationUnitPrice:
          typeof parsed.accommodationUnitPrice === "number" &&
          parsed.accommodationUnitPrice >= 0
            ? parsed.accommodationUnitPrice
            : DEFAULT_UNIT_PRICE_PRESETS.accommodationUnitPrice,
      };
    } catch {
      return DEFAULT_UNIT_PRICE_PRESETS;
    }
  },

  setUnitPricePresets(presets: UnitPricePresets): void {
    if (!isBrowserStorageAvailable()) return;
    window.localStorage.setItem(STORAGE_KEYS.UNIT_PRESETS, JSON.stringify(presets));
  },

  getSavedPlans(): SavedPlanSnapshot[] {
    if (!isBrowserStorageAvailable()) return [];
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.SAVED_PLANS);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return (parsed as SavedPlanSnapshot[]).map((snap) => ({
        ...snap,
        plan: normalizeFieldTripPlan(snap.plan),
        form: normalizeFormInput(snap.form),
      }));
    } catch {
      return [];
    }
  },

  savePlanSnapshot(plan: FieldTripPlan, form: FieldTripFormInput): SavedPlanSnapshot[] {
    const existing = this.getSavedPlans();
    const now = new Date().toISOString();
    const normalizedPlan = normalizeFieldTripPlan({ ...plan, updatedAt: now });
    const normalizedForm = normalizeFormInput(form);

    const snapshot: SavedPlanSnapshot = {
      id: normalizedPlan.id,
      title:
        normalizedPlan.document.title ||
        `${normalizedPlan.meta.placeName} 현장체험학습 기본계획`,
      placeName: normalizedPlan.meta.placeName,
      tripDate: normalizedPlan.meta.tripDate,
      schoolLevel: normalizedPlan.meta.schoolLevel,
      grade: normalizedPlan.meta.grade,
      studentCount: normalizedPlan.meta.studentCount,
      updatedAt: now,
      plan: normalizedPlan,
      form: normalizedForm,
    };

    const filtered = existing.filter((item) => item.id !== normalizedPlan.id);
    const updated = [snapshot, ...filtered].slice(0, MAX_SAVED_PLANS);

    if (isBrowserStorageAvailable()) {
      window.localStorage.setItem(STORAGE_KEYS.SAVED_PLANS, JSON.stringify(updated));
    }
    return updated;
  },

  deletePlanSnapshot(id: string): SavedPlanSnapshot[] {
    const updated = this.getSavedPlans().filter((item) => item.id !== id);
    if (isBrowserStorageAvailable()) {
      window.localStorage.setItem(STORAGE_KEYS.SAVED_PLANS, JSON.stringify(updated));
    }
    return updated;
  },

  duplicatePlanSnapshot(id: string): SavedPlanSnapshot[] {
    const existing = this.getSavedPlans();
    const source = existing.find((item) => item.id === id);
    if (!source) return existing;

    const newId = `plan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date().toISOString();
    const copyTitle = `${source.title} (사본)`;
    const copied: SavedPlanSnapshot = {
      ...source,
      id: newId,
      title: copyTitle,
      updatedAt: now,
      plan: {
        ...source.plan,
        id: newId,
        createdAt: now,
        updatedAt: now,
        document: {
          ...source.plan.document,
          title: copyTitle,
        },
      },
    };

    const updated = [copied, ...existing].slice(0, MAX_SAVED_PLANS);
    if (isBrowserStorageAvailable()) {
      window.localStorage.setItem(STORAGE_KEYS.SAVED_PLANS, JSON.stringify(updated));
    }
    return updated;
  },

  getLastForm(): FieldTripFormInput | null {
    if (!isBrowserStorageAvailable()) return null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.LAST_FORM);
      return raw ? normalizeFormInput(JSON.parse(raw) as FieldTripFormInput) : null;
    } catch {
      return null;
    }
  },

  setLastForm(form: FieldTripFormInput): void {
    if (!isBrowserStorageAvailable()) return;
    window.localStorage.setItem(
      STORAGE_KEYS.LAST_FORM,
      JSON.stringify(normalizeFormInput(form))
    );
  },

  getSchoolProfile(): SchoolProfile | null {
    if (!isBrowserStorageAvailable()) return null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.SCHOOL_PROFILE);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<SchoolProfile>;
      return {
        ...DEFAULT_SCHOOL_PROFILE,
        ...parsed,
      };
    } catch {
      return null;
    }
  },

  setSchoolProfile(profile: SchoolProfile): void {
    if (!isBrowserStorageAvailable()) return;
    window.localStorage.setItem(STORAGE_KEYS.SCHOOL_PROFILE, JSON.stringify(profile));
    this.setUnitPricePresets({
      busUnitPrice: profile.busUnitPrice,
      mealUnitPrice: profile.mealUnitPrice,
      insuranceUnitPrice: profile.insuranceUnitPrice,
      accommodationUnitPrice: profile.accommodationUnitPrice,
    });
  },

  clearSchoolProfile(): void {
    if (!isBrowserStorageAvailable()) return;
    window.localStorage.removeItem(STORAGE_KEYS.SCHOOL_PROFILE);
  },
};
