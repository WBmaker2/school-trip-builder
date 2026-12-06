import { z } from "zod";
import type { FieldTripFormInput, FieldTripPlan } from "../types/fieldTrip";
import { sanitizeFilenameSegment } from "./hwpx/xmlEscape";
import { checkFormPii } from "./piiSanitizer";
import { normalizeFieldTripPlan, normalizeFormInput } from "./storageManager";

export const PLAN_BUNDLE_APP_ID = "school-trip-builder";
export const PLAN_BUNDLE_SCHEMA_VERSION = 2;
const MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2MB

export interface PlanJsonBundle {
  app: typeof PLAN_BUNDLE_APP_ID;
  schemaVersion: number;
  exportedAt: string;
  form: FieldTripFormInput;
  plan: FieldTripPlan;
}

const planBundleEnvelopeSchema = z.object({
  app: z.literal(PLAN_BUNDLE_APP_ID),
  schemaVersion: z.number().int().min(1).max(10),
  exportedAt: z.string(),
  form: z.object({
    placeName: z.string().min(1),
    departureRegion: z.string(),
    schoolLevel: z.enum(["초등학교", "중학교", "고등학교"]),
    grade: z.string(),
    studentCount: z.number().int().min(1),
    teacherCount: z.number().int().min(1),
    tripDate: z.string(),
    startTime: z.string(),
    endTime: z.string(),
    mealOption: z.enum(["도시락", "단체식당", "미포함"]),
    includeInsurance: z.boolean(),
    deepSafetyReview: z.boolean(),
    schoolName: z.string().default(""),
    specialNotes: z.string().default(""),
  }).passthrough(),
  plan: z.object({
    id: z.string().min(1),
    meta: z.object({
      placeName: z.string().min(1),
      studentCount: z.number().int().min(1),
      teacherCount: z.number().int().min(1),
    }).passthrough(),
    document: z.object({
      title: z.string(),
      purpose: z.string(),
      policies: z.array(z.string()),
      expectedEffects: z.array(z.string()),
    }),
    schedule: z.array(z.any()),
    staffRoles: z.array(z.any()),
    safety: z.object({
      venueAddress: z.string(),
    }).passthrough(),
    budgetItems: z.array(z.any()),
    parentNotice: z.object({
      headline: z.string(),
      greeting: z.string(),
    }).passthrough(),
    citations: z.object({
      maps: z.array(z.any()),
      search: z.array(z.any()),
    }),
  }).passthrough(),
});

export function serializePlanBundle(
  plan: FieldTripPlan,
  form: FieldTripFormInput
): string {
  const bundle: PlanJsonBundle = {
    app: PLAN_BUNDLE_APP_ID,
    schemaVersion: PLAN_BUNDLE_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    form: normalizeFormInput(form),
    plan: normalizeFieldTripPlan(plan),
  };
  return JSON.stringify(bundle, null, 2);
}

export function parsePlanBundle(rawText: string): {
  form: FieldTripFormInput;
  plan: FieldTripPlan;
} {
  if (new Blob([rawText]).size > MAX_IMPORT_BYTES) {
    throw new Error("파일 크기가 2MB를 초과하여 불러올 수 없습니다.");
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new Error("올바른 JSON 파일 형식이 아닙니다.");
  }

  const validated = planBundleEnvelopeSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new Error(
      "현장체험학습 기안서 빌더(.json) 규격과 일치하지 않습니다. 파일이 손상되었는지 확인해 주세요."
    );
  }

  const normalizedForm = normalizeFormInput(
    validated.data.form as unknown as FieldTripFormInput
  );
  const normalizedPlan = normalizeFieldTripPlan(
    validated.data.plan as unknown as FieldTripPlan
  );

  // Re-run PII check on imported form fields
  const piiCheck = checkFormPii(normalizedForm);
  if (piiCheck.hasViolation) {
    throw new Error(
      `불러온 파일에 개인정보 의심 항목이 포함되어 차단되었습니다: ${piiCheck.violations[0].message}`
    );
  }

  return {
    form: normalizedForm,
    plan: normalizedPlan,
  };
}

export function downloadPlanJsonFile(
  plan: FieldTripPlan,
  form: FieldTripFormInput
): string {
  const json = serializePlanBundle(plan, form);
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const place = sanitizeFilenameSegment(plan.meta.placeName);
  const grade = sanitizeFilenameSegment(plan.meta.grade);
  const filename = `현장체험학습_공유파일_${grade}_${place}.json`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
