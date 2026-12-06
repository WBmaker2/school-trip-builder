import type { FieldTripFormInput } from "../types/fieldTrip";

export type PiiViolationType =
  | "PHONE_NUMBER"
  | "RRN"
  | "EMAIL"
  | "PERSONAL_NAME_PATTERN";

export interface PiiViolation {
  field: string;
  fieldLabel: string;
  type: PiiViolationType;
  match: string;
  message: string;
}

export interface PiiCheckResult {
  hasViolation: boolean;
  violations: PiiViolation[];
}

// Korean mobile numbers: 010-1234-5678, 010 1234 5678, 01012345678
const MOBILE_PHONE_REGEX =
  /\b01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}\b/g;

// Korean landline numbers: 02-123-4567, 031-1234-5678
const LANDLINE_PHONE_REGEX =
  /\b0(?:2|[3-6][1-5])[-.\s]\d{3,4}[-.\s]\d{4}\b/g;

// Korean Resident Registration Number (주민등록번호): 6 digits - 7 digits (1~4 or 5~8)
const RRN_REGEX =
  /\b\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[-\s]?[1-8]\d{6}\b/g;

// Email addresses
const EMAIL_REGEX =
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

// Suspicious personal name context patterns (e.g. "학생: 김철수", "담당자 홍길동", "김철수(3반)", "이영희 학생", "박민수 선생님")
const PERSONAL_NAME_CONTEXT_REGEX =
  /(?:(?:학생|담임|담당자|인솔자|교사|학부모|보호자|운전기사|기사님)\s*[:：]?\s*([가-힣]{2,4})(?:\s|$|,|\.)|([가-힣]{2,4})\s*(?:학생|선생님|교사|학부모|보호자|어린이|군|양)(?:\s|$|,|\.)|([가-힣]{2,4})\s*\(\s*\d+\s*(?:학년|반|번))/g;

// Common safe words that may precede "학생", "교사", etc. without being personal names
const SAFE_PREFIX_WORDS = new Set([
  "초등",
  "중등",
  "고등",
  "전체",
  "모든",
  "대상",
  "참여",
  "참가",
  "인솔",
  "담임",
  "보건",
  "안전",
  "특수",
  "장애",
  "알레르기",
  "저학년",
  "고학년",
  "전교생",
  "재학생",
  "희망",
  "미참여",
  "교내",
  "현장",
  "담당",
  "학년",
  "소속",
]);

function maskSample(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length <= 4) return `${trimmed[0]}***`;
  return `${trimmed.slice(0, 3)}***${trimmed.slice(-2)}`;
}

export function scanTextForPii(
  text: string,
  field: string,
  fieldLabel: string
): PiiViolation[] {
  if (!text || !text.trim()) return [];
  const violations: PiiViolation[] = [];

  for (const match of text.matchAll(RRN_REGEX)) {
    violations.push({
      field,
      fieldLabel,
      type: "RRN",
      match: maskSample(match[0]),
      message: `${fieldLabel}에 주민등록번호 형식(${maskSample(match[0])})이 감지되었습니다.`,
    });
  }

  for (const match of text.matchAll(MOBILE_PHONE_REGEX)) {
    violations.push({
      field,
      fieldLabel,
      type: "PHONE_NUMBER",
      match: maskSample(match[0]),
      message: `${fieldLabel}에 휴대전화번호(${maskSample(match[0])})가 감지되었습니다.`,
    });
  }

  for (const match of text.matchAll(LANDLINE_PHONE_REGEX)) {
    violations.push({
      field,
      fieldLabel,
      type: "PHONE_NUMBER",
      match: maskSample(match[0]),
      message: `${fieldLabel}에 전화번호(${maskSample(match[0])})가 감지되었습니다.`,
    });
  }

  for (const match of text.matchAll(EMAIL_REGEX)) {
    violations.push({
      field,
      fieldLabel,
      type: "EMAIL",
      match: maskSample(match[0]),
      message: `${fieldLabel}에 이메일 주소(${maskSample(match[0])})가 감지되었습니다.`,
    });
  }

  for (const match of text.matchAll(PERSONAL_NAME_CONTEXT_REGEX)) {
    const candidate = (match[1] || match[2] || match[3] || "").trim();
    if (!candidate || SAFE_PREFIX_WORDS.has(candidate)) continue;
    // Skip words ending in common institutional suffixes
    if (/(?:학교|학년|기관|단체|센터|과학관|박물관|미술관|수목원|공원)$/.test(candidate)) {
      continue;
    }
    violations.push({
      field,
      fieldLabel,
      type: "PERSONAL_NAME_PATTERN",
      match: `${candidate[0]}*${candidate.slice(2)}`,
      message: `${fieldLabel}에 실명 의심 표현("${candidate[0]}*${candidate.slice(2)}")이 포함되어 있습니다. 학생·교사 실명은 제거한 뒤 전송해 주세요.`,
    });
  }

  return violations;
}

export function checkFormPii(form: FieldTripFormInput): PiiCheckResult {
  const fieldsToScan: Array<{ key: keyof FieldTripFormInput; label: string }> = [
    { key: "schoolName", label: "학교명" },
    { key: "placeName", label: "체험학습 장소명" },
    { key: "departureRegion", label: "출발 지역" },
    { key: "grade", label: "대상 학년" },
    { key: "specialNotes", label: "특이사항·요청 메모" },
  ];

  const violations: PiiViolation[] = [];
  for (const { key, label } of fieldsToScan) {
    const value = form[key];
    if (typeof value === "string") {
      violations.push(...scanTextForPii(value, String(key), label));
    }
  }

  // Scan additional waypoints
  if (Array.isArray(form.waypoints)) {
    form.waypoints.forEach((wp, idx) => {
      if (wp.placeName) {
        violations.push(
          ...scanTextForPii(wp.placeName, `waypoints[${idx}]`, `경유지 ${idx + 1}`)
        );
      }
    });
  }

  // Scan accommodation name if overnight
  if (form.accommodation?.name) {
    violations.push(
      ...scanTextForPii(form.accommodation.name, "accommodation.name", "숙소명")
    );
  }

  return {
    hasViolation: violations.length > 0,
    violations,
  };
}

/**
 * Strips detected PII patterns from free-form text if the user chooses auto-sanitize.
 */
export function sanitizeTextPii(text: string): string {
  return text
    .replace(RRN_REGEX, "[주민번호 삭제됨]")
    .replace(MOBILE_PHONE_REGEX, "[연락처 삭제됨]")
    .replace(LANDLINE_PHONE_REGEX, "[전화번호 삭제됨]")
    .replace(EMAIL_REGEX, "[이메일 삭제됨]");
}
