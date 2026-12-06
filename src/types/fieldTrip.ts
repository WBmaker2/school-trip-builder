export type SchoolLevel = "초등학교" | "중학교" | "고등학교";

export type MealOption = "도시락" | "단체식당" | "미포함";

export type TripDuration = "당일" | "1박 2일" | "2박 3일";

export type ApprovalLineConfig = "4step" | "3step" | "none";

export type HwpxExportMode =
  | "plan"
  | "notice"
  | "combined"
  | "pre_visit"
  | "bus_check"
  | "settlement"
  | "bus_roster"
  | "worksheet"
  | "bilingual_notice"
  | "safety_cards"
  | "council_agenda"
  | "edufine_budget";

export type NoticeLanguage = "en" | "zh" | "vi" | "ja";

export interface TranslatedParentNotice {
  lang: NoticeLanguage;
  languageLabel: string;
  headline: string;
  greeting: string;
  summaryItems: {
    label: string;
    value: string;
  }[];
  preparationItems: string[];
  safetyNotice: string;
  consentDeadline: string;
  consentTitle: string;
  consentAgreementLine: string;
  mobileAlertText: string;
  translatedAt: string;
}

export interface SchoolProfile {
  schoolName: string;
  departureRegion: string;
  schoolLevel: SchoolLevel;
  defaultApprovalLine: ApprovalLineConfig;
  defaultMealOption: MealOption;
  busUnitPrice: number;
  mealUnitPrice: number;
  insuranceUnitPrice: number;
  accommodationUnitPrice: number;
}

export type ActiveTab = "plan" | "safety" | "budget" | "notice" | "dispatch";

export type PipelineStage =
  | "idle"
  | "stage1_2"
  | "stage1_retry"
  | "stage2_retry"
  | "stage3"
  | "done"
  | "error";

export type RequerySection = "maps" | "search" | "document";

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface WaypointInput {
  id: string;
  day: number; // 1, 2, 3
  placeName: string;
  coords?: Coordinates;
}

export interface AccommodationInput {
  name: string;
  unitPricePerNight: number;
}

export interface FieldTripFormInput {
  schoolName: string;
  placeName: string;
  departureRegion: string;
  schoolLevel: SchoolLevel;
  grade: string;
  studentCount: number;
  teacherCount: number;
  tripDate: string; // YYYY-MM-DD (departure date)
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  tripDuration?: TripDuration;
  waypoints?: WaypointInput[];
  accommodation?: AccommodationInput;
  coords?: Coordinates;
  busCountOverride?: number | null;
  mealOption: MealOption;
  includeInsurance: boolean;
  deepSafetyReview: boolean; // false => medium, true => high
  specialNotes: string;
}

export interface PlaceCitation {
  name: string;
  url: string;
  placeId?: string;
}

export interface UrlCitation {
  title: string;
  url: string;
  citedText?: string;
}

export interface Stage1MapsResult {
  rawText: string;
  placeCitations: PlaceCitation[];
  fetchedAt: string;
  durationMs: number;
}

export interface Stage2VenueInfo {
  officialName: string;
  studentGroupFee: number;
  studentFeeNote: string;
  teacherFreeAdmission: boolean;
  teacherFee: number;
  operatingHours: string;
  closedDays: string;
  reservationMethod: string;
  reservationUrl: string;
  indoorAvailableOnRain: boolean;
  rainyDayNote: string;
  estimatedMealUnitPrice: number;
  urlCitations: UrlCitation[];
  fetchedAt: string;
  durationMs: number;
}

export interface ScheduleItem {
  id: string;
  day?: number; // 1 for single day, 1..3 for multi-day
  timeRange: string;
  activity: string;
  location: string;
  leadRole: string;
  safetyNote: string;
}

export interface StaffRole {
  id: string;
  roleName: string;
  assignedCount: number;
  responsibilities: string[];
}

export interface LocationPoint {
  name: string;
  detail: string;
  distanceOrNote: string;
}

export interface OvernightSafety {
  accommodationName: string;
  curfewTime: string;
  nightPatrolPlan: string;
  fireEvacuationNote: string;
}

export interface SafetyManual {
  venueAddress: string;
  busParking: LocationPoint[];
  nearbyRestaurants: LocationPoint[];
  emergencyHospitals: LocationPoint[];
  restroomsAndAccessibility: string;
  preTripChecklist: string[];
  rainyDayPlan: string;
  emergencyContacts: {
    label: string;
    number: string;
  }[];
  overnightSafety?: OvernightSafety;
}

export type BudgetCategory =
  | "교통비"
  | "입장·체험비"
  | "식비"
  | "숙박비"
  | "보험·안전"
  | "기타";

export interface BudgetItem {
  id: string;
  category: BudgetCategory;
  itemName: string;
  unitPrice: number;
  quantity: number;
  unit: string;
  note: string;
  isSchoolFunded: boolean;
  /** Actual executed amount in KRW for post-trip settlement */
  actualAmount?: number | null;
  settlementNote?: string;
}

export interface BudgetSummary {
  recommendedBusCount: number;
  totalBudget: number;
  schoolSupport: number;
  parentTotalBurden: number;
  perStudentRaw: number;
  perStudentCost: number;
  roundUpTo100: boolean;
}

export interface SettlementSummary {
  plannedTotal: number;
  actualTotal: number;
  schoolPlanned: number;
  schoolActual: number;
  parentPlanned: number;
  parentActual: number;
  totalBalance: number; // plannedTotal - actualTotal
  parentBalance: number; // parentCollectedTotal - parentActual
  perStudentCollected: number;
  perStudentActual: number;
  perStudentRefund: number; // positive => refund to parents, negative => additional collection
  parentCollectedTotal: number;
}

export interface BusAssignment {
  busNumber: number;
  classLabels: string;
  studentCount: number;
  teacherCount: number;
  leadTeacherRole: string;
  checkpoints: {
    departure: boolean;
    arrival: boolean;
    lunch: boolean;
    returnTrip: boolean;
  };
}

export interface ParentNotice {
  headline: string;
  greeting: string;
  summaryItems: {
    label: string;
    value: string;
  }[];
  preparationItems: string[];
  safetyNotice: string;
  consentDeadline: string;
  mobileAlertText: string;
}

export interface FieldTripDocument {
  title: string;
  purpose: string;
  policies: string[];
  expectedEffects: string[];
}

export interface FieldTripPlan {
  id: string;
  createdAt: string;
  updatedAt: string;
  modelUsed: string;
  thinkingLevel: "medium" | "high";
  approvalLine?: ApprovalLineConfig;
  autoSyncNoticeBudget?: boolean;
  meta: {
    schoolName: string;
    placeName: string;
    waypoints?: WaypointInput[];
    departureRegion: string;
    tripDate: string;
    tripDuration?: TripDuration;
    tripDays?: number;
    startTime: string;
    endTime: string;
    schoolLevel: SchoolLevel;
    grade: string;
    studentCount: number;
    teacherCount: number;
    mealOption: MealOption;
    includeInsurance: boolean;
    busCount: number;
    accommodationName?: string;
  };
  venueSummary: {
    operatingHours: string;
    closedDays: string;
    reservationMethod: string;
    reservationUrl: string;
    teacherFreeAdmission: boolean;
    studentFeeNote: string;
    indoorAvailableOnRain: boolean;
  };
  document: FieldTripDocument;
  schedule: ScheduleItem[];
  staffRoles: StaffRole[];
  safety: SafetyManual;
  budgetItems: BudgetItem[];
  roundUpTo100: boolean;
  parentNotice: ParentNotice;
  translatedNotices?: Partial<Record<NoticeLanguage, TranslatedParentNotice>>;
  busAssignments?: BusAssignment[];
  citations: {
    maps: PlaceCitation[];
    search: UrlCitation[];
  };
  /** Cached intermediate results for selective re-query without burning grounding quota */
  cache?: {
    stage1?: Stage1MapsResult;
    stage2?: Stage2VenueInfo;
  };
}

export interface SavedPlanSnapshot {
  id: string;
  title: string;
  placeName: string;
  tripDate: string;
  schoolLevel: SchoolLevel;
  grade: string;
  studentCount: number;
  updatedAt: string;
  plan: FieldTripPlan;
  form: FieldTripFormInput;
}

export interface UnitPricePresets {
  busUnitPrice: number;
  mealUnitPrice: number;
  insuranceUnitPrice: number;
  accommodationUnitPrice?: number;
}

export interface StageProgress {
  stage1Status: "idle" | "running" | "done" | "error";
  stage1Ms?: number;
  stage2Status: "idle" | "running" | "done" | "error";
  stage2Ms?: number;
  stage3Status: "idle" | "running" | "done" | "error";
  stage3Ms?: number;
  usedSequentialFallback?: boolean;
}

export function getTripDays(duration?: TripDuration): number {
  if (duration === "1박 2일") return 2;
  if (duration === "2박 3일") return 3;
  return 1;
}
