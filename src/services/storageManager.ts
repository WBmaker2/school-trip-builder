import type {
  FieldTripFormInput,
  FieldTripPlan,
  SavedPlanSnapshot,
  UnitPricePresets,
} from "../types/fieldTrip";
import { DEFAULT_UNIT_PRICE_PRESETS } from "./budgetCalculator";

const STORAGE_KEYS = {
  API_KEY: "stb_gemini_api_key_v1",
  SAVED_PLANS: "stb_saved_plans_v1",
  UNIT_PRESETS: "stb_unit_price_presets_v1",
  LAST_FORM: "stb_last_form_v1",
} as const;

const MAX_SAVED_PLANS = 10;

function isBrowserStorageAvailable(): boolean {
  try {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  } catch {
    return false;
  }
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
      return Array.isArray(parsed) ? (parsed as SavedPlanSnapshot[]) : [];
    } catch {
      return [];
    }
  },

  savePlanSnapshot(plan: FieldTripPlan, form: FieldTripFormInput): SavedPlanSnapshot[] {
    const existing = this.getSavedPlans();
    const now = new Date().toISOString();
    const snapshot: SavedPlanSnapshot = {
      id: plan.id,
      title: plan.document.title || `${plan.meta.placeName} 현장체험학습 기본계획`,
      placeName: plan.meta.placeName,
      tripDate: plan.meta.tripDate,
      schoolLevel: plan.meta.schoolLevel,
      grade: plan.meta.grade,
      studentCount: plan.meta.studentCount,
      updatedAt: now,
      plan: { ...plan, updatedAt: now },
      form: { ...form },
    };

    const filtered = existing.filter((item) => item.id !== plan.id);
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
      return raw ? (JSON.parse(raw) as FieldTripFormInput) : null;
    } catch {
      return null;
    }
  },

  setLastForm(form: FieldTripFormInput): void {
    if (!isBrowserStorageAvailable()) return;
    window.localStorage.setItem(STORAGE_KEYS.LAST_FORM, JSON.stringify(form));
  },
};
