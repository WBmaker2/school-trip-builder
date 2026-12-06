import { describe, expect, it } from "vitest";
import {
  parsePlanBundle,
  serializePlanBundle,
} from "../services/planSerializer";
import {
  createSampleFieldTripPlan,
  DEFAULT_FORM_INPUT,
} from "../services/samplePlan";

describe("planSerializer", () => {
  it("serializes and restores a complete FieldTripPlan + FormInput bundle", () => {
    const plan = createSampleFieldTripPlan();
    const json = serializePlanBundle(plan, DEFAULT_FORM_INPUT);
    const restored = parsePlanBundle(json);

    expect(restored.plan.id).toBe(plan.id);
    expect(restored.plan.meta.placeName).toBe("국립과천과학관");
    expect(restored.plan.busAssignments).toHaveLength(4);
    expect(restored.form.studentCount).toBe(120);
  });

  it("rejects malformed JSON and blocks imported bundles containing PII", () => {
    expect(() => parsePlanBundle("{ invalid json")).toThrow();
    expect(() => parsePlanBundle(JSON.stringify({ app: "other-app" }))).toThrow();

    const plan = createSampleFieldTripPlan();
    const dirtyForm = {
      ...DEFAULT_FORM_INPUT,
      specialNotes: "비상연락처 010-5555-7777",
    };
    const jsonWithPii = serializePlanBundle(plan, dirtyForm);
    expect(() => parsePlanBundle(jsonWithPii)).toThrow(/개인정보/);
  });
});
