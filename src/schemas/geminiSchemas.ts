import { z } from "zod";

/**
 * Stage 2 JSON Schema (passed to Gemini Interactions API response_format)
 * Follows Interactions API supported JSON Schema subset.
 */
export const stage2VenueInfoJsonSchema = {
  type: "object",
  properties: {
    officialName: {
      type: "string",
      description: "Official Korean name of the venue.",
    },
    studentGroupFee: {
      type: "integer",
      description:
        "Admission fee in KRW per student for a school group visit (0 if free).",
    },
    studentFeeNote: {
      type: "string",
      description: "Details on group discount criteria or special exhibitions.",
    },
    teacherFreeAdmission: {
      type: "boolean",
      description: "Whether accompanying teachers receive free admission.",
    },
    teacherFee: {
      type: "integer",
      description:
        "Admission fee in KRW per accompanying teacher (0 if free).",
    },
    operatingHours: {
      type: "string",
      description: "Official operating hours (e.g., 09:30 ~ 17:30).",
    },
    closedDays: {
      type: "string",
      description: "Regular closed days and holiday schedule.",
    },
    reservationMethod: {
      type: "string",
      description: "How school groups book in advance (online, phone, lead time).",
    },
    reservationUrl: {
      type: "string",
      description: "Official website or reservation URL if confirmed, else empty string.",
    },
    indoorAvailableOnRain: {
      type: "boolean",
      description: "Whether the main program can operate indoors on rainy days.",
    },
    rainyDayNote: {
      type: "string",
      description: "Practical note about rainy weather operations.",
    },
    estimatedMealUnitPrice: {
      type: "integer",
      description:
        "Estimated KRW price per person for a group student meal near the venue (e.g., 10000).",
    },
  },
  required: [
    "officialName",
    "studentGroupFee",
    "studentFeeNote",
    "teacherFreeAdmission",
    "teacherFee",
    "operatingHours",
    "closedDays",
    "reservationMethod",
    "reservationUrl",
    "indoorAvailableOnRain",
    "rainyDayNote",
    "estimatedMealUnitPrice",
  ],
} as const;

export const stage2VenueInfoZodSchema = z.object({
  officialName: z.string().default(""),
  studentGroupFee: z.coerce.number().int().min(0).catch(0),
  studentFeeNote: z.string().default("단체 관람 기준 확인 필요"),
  teacherFreeAdmission: z.boolean().catch(true),
  teacherFee: z.coerce.number().int().min(0).catch(0),
  operatingHours: z.string().default("운영시간 공식 홈페이지 확인 필요"),
  closedDays: z.string().default("정기 휴무일 사전 확인 필요"),
  reservationMethod: z.string().default("공식 홈페이지 단체 예약 신청"),
  reservationUrl: z.string().default(""),
  indoorAvailableOnRain: z.boolean().catch(true),
  rainyDayNote: z.string().default("우천 시 실내 관람 위주 운영"),
  estimatedMealUnitPrice: z.coerce.number().int().min(0).catch(10000),
});

/**
 * Stage 3 JSON Schema: Synthesized Korean Official School Field Trip Document
 */
export const fieldTripPlanJsonSchema = {
  type: "object",
  properties: {
    document: {
      type: "object",
      properties: {
        title: {
          type: "string",
          description: "Official Korean document title (e.g., 2026학년도 5학년 현장체험학습 기본계획).",
        },
        purpose: {
          type: "string",
          description: "Concise official Korean purpose statement.",
        },
        policies: {
          type: "array",
          items: { type: "string" },
          description: "4 to 6 policy bullet items in Korean official style (개조식).",
        },
        expectedEffects: {
          type: "array",
          items: { type: "string" },
          description: "3 to 4 expected educational outcomes in Korean official style.",
        },
      },
      required: ["title", "purpose", "policies", "expectedEffects"],
    },
    schedule: {
      type: "array",
      items: {
        type: "object",
        properties: {
          day: { type: "integer", description: "Day number (1 for single-day, 1..3 for multi-day trips)" },
          timeRange: { type: "string", description: "Time range such as 08:50 ~ 09:20" },
          activity: { type: "string", description: "Activity description in Korean" },
          location: { type: "string", description: "Location or movement segment" },
          leadRole: { type: "string", description: "Responsible staff role" },
          safetyNote: { type: "string", description: "Specific safety instruction for this slot" },
        },
        required: ["day", "timeRange", "activity", "location", "leadRole", "safetyNote"],
      },
      description: "Chronological schedule rows covering departure to return (6-9 rows for 1 day, 10-16 rows for multi-day).",
    },
    staffRoles: {
      type: "array",
      items: {
        type: "object",
        properties: {
          roleName: { type: "string", description: "Role title (e.g., 총괄·선두 인솔, 담임 인솔, 후미 안전, 보건·응급)" },
          assignedCount: { type: "integer", description: "Number of teachers assigned to this role" },
          responsibilities: {
            type: "array",
            items: { type: "string" },
            description: "2 to 4 concrete duties",
          },
        },
        required: ["roleName", "assignedCount", "responsibilities"],
      },
    },
    safety: {
      type: "object",
      properties: {
        venueAddress: { type: "string", description: "Korean street address of the venue" },
        busParking: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              detail: { type: "string" },
              distanceOrNote: { type: "string" },
            },
            required: ["name", "detail", "distanceOrNote"],
          },
          description: "Large charter bus parking and safe drop-off points grounded in Stage 1",
        },
        nearbyRestaurants: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              detail: { type: "string" },
              distanceOrNote: { type: "string" },
            },
            required: ["name", "detail", "distanceOrNote"],
          },
          description: "Group-friendly restaurants or lunch spaces grounded in Stage 1",
        },
        emergencyHospitals: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              detail: { type: "string" },
              distanceOrNote: { type: "string" },
            },
            required: ["name", "detail", "distanceOrNote"],
          },
          description: "Nearest emergency rooms / general hospitals grounded in Stage 1",
        },
        restroomsAndAccessibility: {
          type: "string",
          description: "Restroom locations and accessibility facilities for students",
        },
        preTripChecklist: {
          type: "array",
          items: { type: "string" },
          description: "6 to 8 pre-trip safety education and vehicle inspection checklist items",
        },
        rainyDayPlan: {
          type: "string",
          description: "Concrete backup plan for rainy weather or fine dust warnings",
        },
        emergencyContacts: {
          type: "array",
          items: {
            type: "object",
            properties: {
              label: { type: "string" },
              number: { type: "string" },
            },
            required: ["label", "number"],
          },
          description: "Public emergency numbers only (119, 112, 1339, venue desk). Never invent personal phone numbers.",
        },
        overnightSafety: {
          type: "object",
          properties: {
            accommodationName: { type: "string" },
            curfewTime: { type: "string" },
            nightPatrolPlan: { type: "string" },
            fireEvacuationNote: { type: "string" },
          },
          required: ["accommodationName", "curfewTime", "nightPatrolPlan", "fireEvacuationNote"],
          description: "Include for overnight trips (1박 2일 / 2박 3일); optional for day trips.",
        },
      },
      required: [
        "venueAddress",
        "busParking",
        "nearbyRestaurants",
        "emergencyHospitals",
        "restroomsAndAccessibility",
        "preTripChecklist",
        "rainyDayPlan",
        "emergencyContacts",
      ],
    },
    parentNotice: {
      type: "object",
      properties: {
        headline: { type: "string", description: "Parent notice title" },
        greeting: { type: "string", description: "Warm, polite Korean greeting to parents" },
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
          description: "Key summary rows (일시, 장소, 대상, 교통편, 복장·준비물, 예상 경비)",
        },
        preparationItems: {
          type: "array",
          items: { type: "string" },
          description: "List of student preparation items",
        },
        safetyNotice: {
          type: "string",
          description: "Safety reassurance and health/allergy notice for parents",
        },
        consentDeadline: {
          type: "string",
          description: "Suggested consent form return deadline (e.g., 체험학습 5일 전까지)",
        },
        mobileAlertText: {
          type: "string",
          description: "Short mobile notice formatted cleanly for e알리미/하이클래스",
        },
      },
      required: [
        "headline",
        "greeting",
        "summaryItems",
        "preparationItems",
        "safetyNotice",
        "consentDeadline",
        "mobileAlertText",
      ],
    },
  },
  required: ["document", "schedule", "staffRoles", "safety", "parentNotice"],
} as const;

const locationPointZod = z.object({
  name: z.string().default("현장 확인 필요"),
  detail: z.string().default(""),
  distanceOrNote: z.string().default(""),
});

export const stage3SynthesisZodSchema = z.object({
  document: z.object({
    title: z.string(),
    purpose: z.string(),
    policies: z.array(z.string()).default([]),
    expectedEffects: z.array(z.string()).default([]),
  }),
  schedule: z
    .array(
      z.object({
        day: z.coerce.number().int().min(1).max(5).catch(1),
        timeRange: z.string(),
        activity: z.string(),
        location: z.string(),
        leadRole: z.string(),
        safetyNote: z.string(),
      })
    )
    .default([]),
  staffRoles: z
    .array(
      z.object({
        roleName: z.string(),
        assignedCount: z.coerce.number().int().min(0).catch(1),
        responsibilities: z.array(z.string()).default([]),
      })
    )
    .default([]),
  safety: z.object({
    venueAddress: z.string().default("주소 현장 확인 필요"),
    busParking: z.array(locationPointZod).default([]),
    nearbyRestaurants: z.array(locationPointZod).default([]),
    emergencyHospitals: z.array(locationPointZod).default([]),
    restroomsAndAccessibility: z.string().default("현장 화장실 및 편의시설 사전 답사 확인"),
    preTripChecklist: z.array(z.string()).default([]),
    rainyDayPlan: z.string().default("우천 시 실내 관람 동선으로 전환하여 운영"),
    emergencyContacts: z
      .array(
        z.object({
          label: z.string(),
          number: z.string(),
        })
      )
      .default([
        { label: "화재·구조·구급", number: "119" },
        { label: "범죄·긴급신고", number: "112" },
      ]),
    overnightSafety: z
      .object({
        accommodationName: z.string().default("지정 숙소"),
        curfewTime: z.string().default("22:00 인원 점호 및 취침"),
        nightPatrolPlan: z.string().default("인솔교사 2인 1조 교대 순찰 및 층별 비상연락망 유지"),
        fireEvacuationNote: z.string().default("입실 직후 객실별 비상구·완강기·소화기 위치 확인 및 대피 집결지 안내"),
      })
      .optional(),
  }),
  parentNotice: z.object({
    headline: z.string(),
    greeting: z.string(),
    summaryItems: z
      .array(
        z.object({
          label: z.string(),
          value: z.string(),
        })
      )
      .default([]),
    preparationItems: z.array(z.string()).default([]),
    safetyNotice: z.string(),
    consentDeadline: z.string(),
    mobileAlertText: z.string(),
  }),
});

export type Stage3SynthesisOutput = z.infer<typeof stage3SynthesisZodSchema>;
export type Stage2VenueInfoRaw = z.infer<typeof stage2VenueInfoZodSchema>;
