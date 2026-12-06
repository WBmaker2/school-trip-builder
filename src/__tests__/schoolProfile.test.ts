import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_SCHOOL_PROFILE,
  storageManager,
} from "../services/storageManager";

describe("schoolProfile persistence", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    const memoryStorage: Storage = {
      get length() {
        return store.size;
      },
      clear: () => store.clear(),
      getItem: (key: string) => store.get(key) ?? null,
      key: (index: number) => Array.from(store.keys())[index] ?? null,
      removeItem: (key: string) => {
        store.delete(key);
      },
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
    };
    Object.defineProperty(globalThis, "localStorage", {
      value: memoryStorage,
      configurable: true,
    });
    Object.defineProperty(window, "localStorage", {
      value: memoryStorage,
      configurable: true,
    });
  });

  it("persists school profile and synchronizes unit price presets", () => {
    expect(storageManager.getSchoolProfile()).toBeNull();

    storageManager.setSchoolProfile({
      ...DEFAULT_SCHOOL_PROFILE,
      schoolName: "푸른솔초등학교",
      departureRegion: "경기도 용인시 수지구",
      defaultApprovalLine: "3step",
      busUnitPrice: 700000,
      mealUnitPrice: 12000,
      insuranceUnitPrice: 2000,
      accommodationUnitPrice: 60000,
    });

    const loaded = storageManager.getSchoolProfile();
    expect(loaded?.schoolName).toBe("푸른솔초등학교");
    expect(loaded?.departureRegion).toBe("경기도 용인시 수지구");
    expect(loaded?.defaultApprovalLine).toBe("3step");

    const presets = storageManager.getUnitPricePresets();
    expect(presets.busUnitPrice).toBe(700000);
    expect(presets.mealUnitPrice).toBe(12000);
    expect(presets.insuranceUnitPrice).toBe(2000);
    expect(presets.accommodationUnitPrice).toBe(60000);

    storageManager.clearSchoolProfile();
    expect(storageManager.getSchoolProfile()).toBeNull();
  });
});
