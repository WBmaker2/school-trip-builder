import { describe, expect, it } from "vitest";
import { calculateBudgetSummary } from "../services/budgetCalculator";
import { buildEdufineCopyText } from "../services/hwpx/builders/edufineBudgetSectionXml";
import { buildSection0Xml, getHwpxFilename } from "../services/hwpx/hwpxBuilder";
import { createSampleFieldTripPlan } from "../services/samplePlan";

describe("Phase 1 (v3.0) 학운위 안건서 & K-에듀파인 산출기초서", () => {
  it("generates accurate K-에듀파인 copy text matching deterministic budget totals", () => {
    const plan = createSampleFieldTripPlan();
    const summary = calculateBudgetSummary(
      plan.budgetItems,
      plan.meta.studentCount,
      plan.meta.teacherCount,
      plan.roundUpTo100
    );

    const text = buildEdufineCopyText(plan);

    expect(text).toContain("소요경비 지출 품의(안)");
    expect(text).toContain(`${summary.totalBudget.toLocaleString("ko-KR")}원`);
    expect(text).toContain(`${summary.parentTotalBurden.toLocaleString("ko-KR")}원`);
    expect(text).toContain(`${summary.schoolSupport.toLocaleString("ko-KR")}원`);
    expect(text).toContain(`${summary.perStudentCost.toLocaleString("ko-KR")}원`);
    expect(text).toContain("가. 수익자부담경비");
    expect(text).toContain("나. 학교회계 지원금");
  });

  it("includes required sections in council_agenda and edufine_budget section0.xml", () => {
    const plan = createSampleFieldTripPlan();

    const councilXml = buildSection0Xml(plan, "council_agenda");
    expect(councilXml).toContain("학교운영위원회 심의 안건");
    expect(councilXml).toContain("1. 제안 이유");
    expect(councilXml).toContain("2. 주요 운영 내용");
    expect(councilXml).toContain("3. 소요 예산 및 수익자부담경비 산출 내역");
    expect(councilXml).toContain("4. 저소득층·교육급여·다자녀 학생 경비 지원 계획");
    expect(councilXml).toContain("5. 학생 안전관리 및 보험 가입 대책");

    const edufineXml = buildSection0Xml(plan, "edufine_budget");
    expect(edufineXml).toContain("소요경비 산출기초서");
    expect(edufineXml).toContain("1. 재원별 세출 예산 요약");
    expect(edufineXml).toContain("2. 항목별 세부 산출기초 내역");
    expect(edufineXml).toContain("수익자부담경비");
    expect(edufineXml).toContain("학교회계 지원금");

    expect(getHwpxFilename(plan, "council_agenda")).toContain("학운위_심의안건서");
    expect(getHwpxFilename(plan, "edufine_budget")).toContain("에듀파인_산출기초서");
  });
});
