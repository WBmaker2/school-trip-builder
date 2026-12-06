import { describe, expect, it } from "vitest";
import { checkFormPii, sanitizeTextPii, scanTextForPii } from "../services/piiSanitizer";
import { DEFAULT_FORM_INPUT } from "../services/samplePlan";

describe("piiSanitizer", () => {
  it("blocks Korean mobile phone numbers in various formats", () => {
    const v1 = scanTextForPii("연락처 010-1234-5678로 문의", "specialNotes", "특이사항");
    const v2 = scanTextForPii("긴급번호 01098765432", "specialNotes", "특이사항");
    expect(v1.some((v) => v.type === "PHONE_NUMBER")).toBe(true);
    expect(v2.some((v) => v.type === "PHONE_NUMBER")).toBe(true);
  });

  it("blocks Korean resident registration numbers (주민등록번호)", () => {
    const v = scanTextForPii("생년월일 140512-3123456", "specialNotes", "특이사항");
    expect(v.some((v) => v.type === "RRN")).toBe(true);
  });

  it("blocks email addresses and suspicious personal name contexts", () => {
    const emailV = scanTextForPii("회신: teacher@school.kr", "specialNotes", "특이사항");
    expect(emailV.some((v) => v.type === "EMAIL")).toBe(true);

    const nameV1 = scanTextForPii("김철수(3반) 멀미 심함", "specialNotes", "특이사항");
    expect(nameV1.some((v) => v.type === "PERSONAL_NAME_PATTERN")).toBe(true);

    const nameV2 = scanTextForPii("학생: 이영희 알레르기", "specialNotes", "특이사항");
    expect(nameV2.some((v) => v.type === "PERSONAL_NAME_PATTERN")).toBe(true);
  });

  it("allows clean school, venue, and region fields without false positives", () => {
    const result = checkFormPii(DEFAULT_FORM_INPUT);
    expect(result.hasViolation).toBe(false);
    expect(result.violations).toHaveLength(0);

    const safeNote = scanTextForPii(
      "초등 학생 단체 관람, 알레르기 학생 대체식 확인, 인솔 교사 동행",
      "specialNotes",
      "특이사항"
    );
    expect(safeNote).toHaveLength(0);
  });

  it("blocks full form submission when PII is present in specialNotes and sanitizes cleanly", () => {
    const dirtyForm = {
      ...DEFAULT_FORM_INPUT,
      specialNotes: "담당 010-2222-3333 / 150304-4123456",
    };
    const check = checkFormPii(dirtyForm);
    expect(check.hasViolation).toBe(true);

    const cleaned = sanitizeTextPii(dirtyForm.specialNotes);
    expect(cleaned).not.toContain("010-2222-3333");
    expect(cleaned).not.toContain("150304-4123456");
  });
});
