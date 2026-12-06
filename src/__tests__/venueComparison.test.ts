import { describe, expect, it } from "vitest";
import {
  buildComparisonMinutesHwpxBuffer,
  buildComparisonMinutesSection0Xml,
  getComparisonMinutesFilename,
} from "../services/hwpx/builders/comparisonMinutesSectionXml";
import { validateHwpxPackage } from "../services/hwpx/hwpxValidator";
import { DEFAULT_FORM_INPUT } from "../services/samplePlan";
import {
  computeCandidatePerStudentCost,
  createSampleComparisonReport,
} from "../services/venueComparisonService";

describe("Phase 2 (v3.1) 후보지 2~3곳 비교 분석 & 학년 선정 협의록", () => {
  it("builds 3-venue sample comparison with deterministic per-student cost ranking", () => {
    const report = createSampleComparisonReport(DEFAULT_FORM_INPUT);

    expect(report.candidates).toHaveLength(3);
    const [gwacheon, folkVillage, nationalMuseum] = report.candidates;

    expect(gwacheon.placeName).toBe("국립과천과학관");
    expect(folkVillage.placeName).toBe("용인 한국민속촌");
    expect(nationalMuseum.placeName).toBe("국립중앙박물관");

    // Verify deterministic formula matches computeCandidatePerStudentCost
    for (const c of report.candidates) {
      expect(c.estimatedPerStudentCost).toBe(
        computeCandidatePerStudentCost(DEFAULT_FORM_INPUT, c)
      );
    }

    // National Museum (0원) < Gwacheon (2,000원) < Korean Folk Village (18,000원)
    expect(nationalMuseum.estimatedPerStudentCost).toBeLessThan(
      gwacheon.estimatedPerStudentCost
    );
    expect(gwacheon.estimatedPerStudentCost).toBeLessThan(
      folkVillage.estimatedPerStudentCost
    );
  });

  it("generates valid 학년 선정 협의록 .hwpx package with all candidates and signature table", async () => {
    const report = createSampleComparisonReport(DEFAULT_FORM_INPUT);
    report.selectedIndex = 2; // Select 국립중앙박물관

    const xml = buildComparisonMinutesSection0Xml(report);
    expect(xml).toContain("현장체험학습 장소 선정 학년 협의록");
    expect(xml).toContain("국립과천과학관");
    expect(xml).toContain("용인 한국민속촌");
    expect(xml).toContain("국립중앙박물관");
    expect(xml).toContain("★선정");
    expect(xml).toContain("4. 협의 참석 교사 확인 서명");

    const filename = getComparisonMinutesFilename(report);
    expect(filename).toContain("학년선정_협의록");
    expect(filename).toContain("국립중앙박물관");

    const bytes = await buildComparisonMinutesHwpxBuffer(report);
    const validation = await validateHwpxPackage(bytes);
    expect(validation.valid).toBe(true);
    expect(validation.errors).toEqual([]);
  });
});
