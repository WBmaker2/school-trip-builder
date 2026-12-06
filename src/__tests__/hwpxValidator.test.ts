import { describe, expect, it } from "vitest";
import { buildComparisonMinutesHwpxBuffer } from "../services/hwpx/builders/comparisonMinutesSectionXml";
import { estimateRowHeight } from "../services/hwpx/builders/xmlPrimitives";
import { buildHwpxBuffer } from "../services/hwpx/hwpxBuilder";
import { validateHwpxPackage } from "../services/hwpx/hwpxValidator";
import {
  createSampleFieldTripPlan,
  DEFAULT_FORM_INPUT,
} from "../services/samplePlan";
import { createSampleComparisonReport } from "../services/venueComparisonService";
import type { HwpxExportMode } from "../types/fieldTrip";

const ALL_HWPX_MODES: HwpxExportMode[] = [
  "plan",
  "notice",
  "combined",
  "pre_visit",
  "bus_check",
  "settlement",
  "bus_roster",
  "worksheet",
  "bilingual_notice",
  "safety_cards",
  "council_agenda",
  "edufine_budget",
];

describe("hwpxValidator & OWPML structural guarantees (all 13 .hwpx forms)", () => {
  it.each(ALL_HWPX_MODES)(
    "validates '%s' .hwpx package (STORE mimetype, XML well-formedness, 48190 width, unique IDs)",
    async (mode) => {
      const plan = createSampleFieldTripPlan();
      const bytes = await buildHwpxBuffer(plan, mode, { bilingualLang: "en" });
      const result = await validateHwpxPackage(bytes);

      expect(result.errors).toEqual([]);
      expect(result.valid).toBe(true);
      expect(result.uniqueParagraphIds).toBeGreaterThan(0);
      expect(result.uniqueTableIds).toBe(result.tableCount);
      expect(result.tableCount).toBeGreaterThan(0);

      if (mode === "safety_cards") {
        // A4 printable area height is ~70,016 HWPUNIT; 4x2 cards table must fit cleanly on 1 page
        expect(result.maxTableHeight).toBeLessThanOrEqual(64000);
      }
    }
  );

  it("validates 'comparison_minutes' (13th .hwpx form) package cleanly", async () => {
    const report = createSampleComparisonReport(DEFAULT_FORM_INPUT);
    const bytes = await buildComparisonMinutesHwpxBuffer(report);
    const result = await validateHwpxPackage(bytes);

    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
    expect(result.uniqueParagraphIds).toBeGreaterThan(0);
    expect(result.uniqueTableIds).toBe(result.tableCount);
    expect(result.tableCount).toBeGreaterThanOrEqual(4);
  });

  it("dynamically scales estimateRowHeight for long wrapped and multiline cells", () => {
    const colWidths = [10000, 38190];
    const shortHeight = estimateRowHeight(
      { cells: [{ text: "항목" }, { text: "짧은 내용" }] },
      colWidths
    );
    const multilineHeight = estimateRowHeight(
      {
        cells: [
          { text: "긴 항목" },
          {
            text: "첫 번째 줄 안전 수칙입니다.\n두 번째 줄 긴급 대피 요령입니다.\n세 번째 줄 차량 이동 시 주의사항입니다.\n네 번째 줄 집결지 확인 안내입니다.",
          },
        ],
      },
      colWidths
    );

    expect(shortHeight).toBeGreaterThanOrEqual(1800);
    expect(multilineHeight).toBeGreaterThan(shortHeight * 2);
  });
});
