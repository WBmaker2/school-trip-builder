import { z } from "zod";
import type {
  FieldTripPlan,
  NoticeLanguage,
  TranslatedParentNotice,
} from "../types/fieldTrip";
import { calculateBudgetSummary, formatKrw } from "./budgetCalculator";
import {
  callGeminiInteraction,
  extractTextFromInteraction,
  parseJsonSafely,
} from "./geminiClient";

export const NOTICE_LANGUAGES: Array<{
  code: NoticeLanguage;
  label: string;
  nativeLabel: string;
}> = [
  { code: "en", label: "영어", nativeLabel: "English" },
  { code: "zh", label: "중국어", nativeLabel: "中文(简体)" },
  { code: "vi", label: "베트남어", nativeLabel: "Tiếng Việt" },
  { code: "ja", label: "일본어", nativeLabel: "日本語" },
];

const translatedNoticeJsonSchema = {
  type: "object",
  properties: {
    headline: { type: "string" },
    greeting: { type: "string" },
    summaryItems: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          value: { type: "string" },
        },
        required: ["label", "value"],
      },
    },
    preparationItems: {
      type: "array",
      items: { type: "string" },
    },
    safetyNotice: { type: "string" },
    consentDeadline: { type: "string" },
    consentTitle: { type: "string" },
    consentAgreementLine: { type: "string" },
    mobileAlertText: { type: "string" },
  },
  required: [
    "headline",
    "greeting",
    "summaryItems",
    "preparationItems",
    "safetyNotice",
    "consentDeadline",
    "consentTitle",
    "consentAgreementLine",
    "mobileAlertText",
  ],
} as const;

export const translatedNoticeZodSchema = z.object({
  headline: z.string(),
  greeting: z.string(),
  summaryItems: z
    .array(z.object({ label: z.string(), value: z.string() }))
    .default([]),
  preparationItems: z.array(z.string()).default([]),
  safetyNotice: z.string(),
  consentDeadline: z.string(),
  consentTitle: z.string(),
  consentAgreementLine: z.string(),
  mobileAlertText: z.string(),
});

/**
 * Translates the Korean parent notice & consent form into the target language
 * using gemini-3.5-flash-lite (thinking_level: minimal).
 */
export async function translateParentNotice(
  apiKey: string,
  plan: FieldTripPlan,
  targetLang: NoticeLanguage
): Promise<TranslatedParentNotice> {
  const langMeta =
    NOTICE_LANGUAGES.find((l) => l.code === targetLang) ?? NOTICE_LANGUAGES[0];

  const prompt = `You are a professional Korean school-to-parent notice translator helping multicultural families understand school field trip notices clearly and warmly.
Translate the following Korean school parent notice JSON into natural, polite ${langMeta.nativeLabel} (${langMeta.label}).
Rules:
1. Keep dates, times, headcounts, and KRW amounts exact.
2. Keep Korean proper nouns (school name, venue name) readable by including the original Korean name in parentheses when helpful.
3. Preserve the exact same number of summaryItems and preparationItems in the same order.
4. Provide consentTitle (translated consent form title) and consentAgreementLine (translated consent agreement sentence).

[Source Korean Parent Notice]
${JSON.stringify(
    {
      schoolName: plan.meta.schoolName || "○○학교",
      placeName: plan.meta.placeName,
      grade: plan.meta.grade,
      ...plan.parentNotice,
    },
    null,
    2
  )}`;

  const interaction = await callGeminiInteraction(apiKey, {
    input: prompt,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: translatedNoticeJsonSchema as unknown as Record<string, unknown>,
    },
    thinking_level: "minimal",
  });

  const rawText = extractTextFromInteraction(interaction);
  const parsed = translatedNoticeZodSchema.parse(parseJsonSafely(rawText));

  return {
    lang: targetLang,
    languageLabel: `${langMeta.label} (${langMeta.nativeLabel})`,
    ...parsed,
    translatedAt: new Date().toISOString(),
  };
}

/**
 * Offline/no-API-key fallback English preview for the sample or quick preview.
 */
export function createSampleEnglishTranslation(
  plan: FieldTripPlan
): TranslatedParentNotice {
  const summary = calculateBudgetSummary(
    plan.budgetItems,
    plan.meta.studentCount,
    plan.meta.teacherCount,
    plan.roundUpTo100
  );
  const school = plan.meta.schoolName || "School";
  const costText = formatKrw(summary.perStudentCost);

  return {
    lang: "en",
    languageLabel: "영어 (English · 기본 미리보기)",
    headline: `School Field Trip Notice & Consent Form — ${plan.meta.placeName}`,
    greeting: `Dear Parents and Guardians, ${school} is planning an educational field trip to ${plan.meta.placeName} for ${plan.meta.grade} students. Student safety is our highest priority throughout the trip. Please review the details below and return the signed consent slip by the deadline.`,
    summaryItems: [
      {
        label: "Date & Time",
        value: `${plan.meta.tripDate} (${plan.meta.startTime} ~ ${plan.meta.endTime}) [${plan.meta.tripDuration ?? "Day Trip"}]`,
      },
      {
        label: "Destination",
        value: `${plan.meta.placeName} (${plan.safety.venueAddress})`,
      },
      {
        label: "Participants",
        value: `${plan.meta.grade} — ${plan.meta.studentCount} students (${plan.meta.teacherCount} accompanying teachers)`,
      },
      {
        label: "Transportation",
        value: `${plan.meta.busCount} chartered 45-seat buses (pre-trip safety & breathalyzer inspection completed)`,
      },
      {
        label: "Estimated Cost",
        value: `Approx. ${costText} per student (after school support deduction; final settlement to follow)`,
      },
      {
        label: "Lunch",
        value:
          plan.meta.mealOption === "도시락"
            ? "Bring personal lunchbox and drinking water"
            : plan.meta.mealOption === "단체식당"
              ? "Group meal at pre-booked restaurant (allergy info required)"
              : "Not included",
      },
    ],
    preparationItems: [
      "Lunchbox & drinking water (if applicable), wet wipes, small backpack",
      "Writing supplies, comfortable clothing, and sneakers",
      "Personal medication (motion sickness medicine 30 min prior to departure if needed)",
    ],
    safetyNotice:
      "All charter buses undergo mandatory safety checks and driver alcohol screening before departure. Accompanying teachers and health staff will supervise the entire trip. Please note any food allergies, motion sickness, or health conditions on the consent form below.",
    consentDeadline: `Please return to homeroom teacher (${plan.parentNotice.consentDeadline})`,
    consentTitle: `Field Trip Participation Consent Form (${plan.meta.placeName})`,
    consentAgreementLine: `I consent to my child participating in the ${plan.meta.placeName} field trip and following all school safety guidelines.`,
    mobileAlertText: `[${school} ${plan.meta.grade} Field Trip Notice]
• Date: ${plan.meta.tripDate} (${plan.meta.startTime}~${plan.meta.endTime})
• Venue: ${plan.meta.placeName} (${plan.meta.busCount} charter buses)
• Est. Cost: Approx. ${costText} per student (after school support)
• Please check the printed notice and submit the consent form by ${plan.parentNotice.consentDeadline}.`,
    translatedAt: new Date().toISOString(),
  };
}
