import type { SchoolLevel, UrlCitation } from "./fieldTrip";

export type BusAccessRating = "우수" | "보통" | "확인필요";
export type RainyDaySuitability = "실내 가능" | "부분 실내" | "야외 중심";

export interface VenueComparisonItem {
  placeName: string;
  regionOrAddress: string;
  studentGroupFee: number;
  teacherFreeAdmission: boolean;
  estimatedPerStudentCost: number;
  closedDays: string;
  busAccessRating: BusAccessRating;
  busParkingNote: string;
  nearestHospital: string;
  rainyDaySuitability: RainyDaySuitability;
  curriculumLink: string;
  pros: string[];
  cons: string[];
}

export interface VenueComparisonReport {
  schoolName: string;
  schoolLevel: SchoolLevel;
  grade: string;
  studentCount: number;
  teacherCount: number;
  tripDate: string;
  departureRegion: string;
  candidates: VenueComparisonItem[];
  recommendedIndex: number;
  selectedIndex: number;
  selectionReason: string;
  citations: UrlCitation[];
  generatedAt: string;
}
