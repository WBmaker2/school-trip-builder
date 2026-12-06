import { describe, expect, it } from "vitest";
import {
  createSampleEnglishTranslation,
  translatedNoticeZodSchema,
} from "../services/noticeTranslator";
import { createSampleFieldTripPlan } from "../services/samplePlan";

describe("noticeTranslator", () => {
  it("generates a complete offline English preview matching the parent notice structure", () => {
    const plan = createSampleFieldTripPlan();
    const tr = createSampleEnglishTranslation(plan);

    expect(tr.lang).toBe("en");
    expect(tr.headline).toContain("국립과천과학관");
    expect(tr.summaryItems.length).toBeGreaterThanOrEqual(5);
    expect(tr.mobileAlertText).toContain("23,200원");
    expect(() => translatedNoticeZodSchema.parse(tr)).not.toThrow();
  });
});
