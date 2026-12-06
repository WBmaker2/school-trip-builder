import type { FieldTripFormInput, FieldTripPlan } from "../types/fieldTrip";
import { buildInitialBudgetItems } from "./budgetCalculator";
import { generateDefaultBusAssignments } from "./busAssignment";
import { GEMINI_MODEL } from "./geminiClient";

export const DEFAULT_FORM_INPUT: FieldTripFormInput = {
  schoolName: "한빛초등학교",
  placeName: "국립과천과학관",
  departureRegion: "경기도 성남시 분당구",
  schoolLevel: "초등학교",
  grade: "5학년",
  studentCount: 120,
  teacherCount: 6,
  tripDate: "2026-10-15",
  startTime: "08:50",
  endTime: "15:30",
  tripDuration: "당일",
  waypoints: [],
  accommodation: undefined,
  coords: undefined,
  busCountOverride: null,
  mealOption: "도시락",
  includeInsurance: true,
  deepSafetyReview: false,
  specialNotes: "우천 시 실내 전시관 위주 동선 및 천체투영관 단체 관람 연계 희망",
};

export function createSampleFieldTripPlan(): FieldTripPlan {
  const form = DEFAULT_FORM_INPUT;
  const now = new Date().toISOString();

  const budgetItems = buildInitialBudgetItems(form, {
    studentGroupFee: 1500,
    studentFeeNote: "초등학생 20인 이상 학교 단체 할인 기준 (상설전시관)",
    teacherFreeAdmission: true,
    teacherFee: 0,
    estimatedMealUnitPrice: 10000,
  });

  return {
    id: "sample-gwacheon-science",
    createdAt: now,
    updatedAt: now,
    modelUsed: `${GEMINI_MODEL} (샘플 미리보기)`,
    thinkingLevel: "medium",
    approvalLine: "4step",
    autoSyncNoticeBudget: true,
    meta: {
      schoolName: form.schoolName,
      placeName: form.placeName,
      waypoints: [],
      departureRegion: form.departureRegion,
      tripDate: form.tripDate,
      tripDuration: "당일",
      tripDays: 1,
      startTime: form.startTime,
      endTime: form.endTime,
      schoolLevel: form.schoolLevel,
      grade: form.grade,
      studentCount: form.studentCount,
      teacherCount: form.teacherCount,
      mealOption: form.mealOption,
      includeInsurance: form.includeInsurance,
      busCount: 4,
    },
    venueSummary: {
      operatingHours: "09:30 ~ 17:30 (입장 마감 16:30)",
      closedDays: "매주 월요일, 1월 1일, 설날·추석 당일 (방문 예정일 목요일 정상 운영)",
      reservationMethod: "국립과천과학관 공식 홈페이지 단체 관람 사전 예약 (방문 2주 전 권장)",
      reservationUrl: "https://www.sciencecenter.go.kr/",
      teacherFreeAdmission: true,
      studentFeeNote: "초등학생 단체 1,500원 / 인솔교사 공문 지참 시 무료",
      indoorAvailableOnRain: true,
    },
    document: {
      title: "2026학년도 5학년 현장체험학습(국립과천과학관) 기본계획",
      purpose:
        "교실 밖 과학 탐구 체험을 통해 5학년 과학과 교육과정과 연계된 탐구 역량을 기르고, 공동체 질서 의식과 안전 실천 태도를 함양함.",
      policies: [
        "5학년 교육과정(과학·실과·창의적 체험활동)과 연계한 학년 맞춤형 탐구 활동으로 운영함.",
        "사전 답사 및 안전요원·담임교사 역할 분담을 통해 이동·관람 전 과정의 학생 안전을 최우선으로 확보함.",
        "전세버스 4대(45인승, 차량당 32명 내외 탑승)로 안전 여유 좌석을 확보하고, 출발 전 음주측정 및 안전띠 점검을 의무화함.",
        "경제적 부담 경감을 위해 인솔교사 입장료, 여행자보험, 구급용품비는 학교회계에서 지원함.",
        "우천 및 미세먼지 경보 발령 시에도 실내 상설전시관 중심으로 차질 없이 운영할 수 있도록 대체 동선을 확보함.",
      ],
      expectedEffects: [
        "기초과학·첨단기술·우주항공 전시 체험을 통한 과학적 호기심 및 자기주도적 탐구 태도 신장",
        "모둠별 협동 미션 수행을 통한 또래 간 배려심과 공공장소 에티켓 체득",
        "교통안전 및 다중이용시설 안전 수칙의 현장 실천 능력 강화",
      ],
    },
    schedule: [
      {
        id: "sch-1",
        timeRange: "08:50 ~ 09:10",
        activity: "학급별 집결, 인원 점검 및 차량 탑승 안전교육",
        location: "학교 운동장",
        leadRole: "담임교사·학년부장",
        safetyNote: "운전자 음주측정 확인, 비상망치 위치 안내 및 전 좌석 안전띠 착용 점검",
      },
      {
        id: "sch-2",
        timeRange: "09:10 ~ 09:50",
        activity: "체험학습 장소 이동",
        location: "학교 → 국립과천과학관",
        leadRole: "차량별 인솔교사",
        safetyNote: "주행 중 이동 금지, 멀미 학생 사전 파악 및 앞좌석 배치",
      },
      {
        id: "sch-3",
        timeRange: "09:50 ~ 10:15",
        activity: "대형버스 하차, 단체 입장 수속 및 관람 유의사항 안내",
        location: "국립과천과학관 중앙홀 광장",
        leadRole: "총괄·선두 인솔교사",
        safetyNote: "대형버스 하차 구역 안전선 내 2열 정렬 이동, 미아 방지 명찰·연락처 확인",
      },
      {
        id: "sch-4",
        timeRange: "10:15 ~ 12:00",
        activity: "오전 주제 체험(과학탐구관·기초과학관 모둠 탐구)",
        location: "상설전시관 1층",
        leadRole: "학급 담임교사",
        safetyNote: "학급별 4인 1조 이동, 에스컬레이터 손잡이 잡기 및 뛰지 않기 지도",
      },
      {
        id: "sch-5",
        timeRange: "12:00 ~ 13:00",
        activity: "중식 및 휴식, 화장실 이용",
        location: "단체 도시락 식사 구역(실내/야외)",
        leadRole: "전체 인솔교사·보건담당",
        safetyNote: "식전 손 씻기, 음식물 알레르기 학생 확인, 쓰레기 분리배출 지도",
      },
      {
        id: "sch-6",
        timeRange: "13:00 ~ 14:30",
        activity: "오후 주제 체험(첨단기술관·자연사관 및 탐구 활동지 정리)",
        location: "상설전시관 2층",
        leadRole: "학급 담임교사·후미 안전",
        safetyNote: "관람 종료 10분 전 집합 장소 안내, 낙오 학생 여부 수시 확인",
      },
      {
        id: "sch-7",
        timeRange: "14:30 ~ 14:50",
        activity: "전체 집결, 최종 인원 점검 및 전세버스 탑승",
        location: "대형버스 승차장",
        leadRole: "총괄·담임교사",
        safetyNote: "학급별 번호 호명 출석 확인 후 탑승, 분실물 점검",
      },
      {
        id: "sch-8",
        timeRange: "14:50 ~ 15:30",
        activity: "학교 복귀 및 안전 귀가 지도",
        location: "국립과천과학관 → 학교",
        leadRole: "전체 인솔교사",
        safetyNote: "하차 시 주변 차량 통제 확인 후 학급별 하교 지도",
      },
    ],
    staffRoles: [
      {
        id: "role-1",
        roleName: "총괄 및 선두 인솔",
        assignedCount: 1,
        responsibilities: [
          "현장체험학습 전체 일정 조율 및 과학관 안내데스크 단체 입장 수속",
          "전세버스 배차·주차 동선 확인 및 우천 시 동선 전환 결정",
          "비상 상황 발생 시 학교장 보고 및 유관기관(119·병원) 연락 총괄",
        ],
      },
      {
        id: "role-2",
        roleName: "학급 담임 인솔",
        assignedCount: 3,
        responsibilities: [
          "학급별 학생 출결 확인(출발·하차·점심·복귀 4회 이상 인원 점검)",
          "모둠별 전시관 탐구 활동 지도 및 안전 수칙 준수 확인",
          "건강 이상 및 멀미·알레르기 보유 학생 밀착 관리",
        ],
      },
      {
        id: "role-3",
        roleName: "후미 안전 및 질서 유지",
        assignedCount: 1,
        responsibilities: [
          "이동 대열 후미 낙오자 방지 및 횡단보도·주차장 구간 안전 통제",
          "화장실 및 휴게 구역 잔류 인원 최종 확인",
        ],
      },
      {
        id: "role-4",
        roleName: "보건·응급 대응",
        assignedCount: 1,
        responsibilities: [
          "구급함(소독약·밴드·냉찜질팩·체온계·멀미약 등) 휴대 및 초기 처치",
          "응급 환자 발생 시 인근 종합병원(한림대학교성심병원 등) 동행 이송",
        ],
      },
    ],
    safety: {
      venueAddress: "경기도 과천시 상하벌로 110 (과천동 758)",
      busParking: [
        {
          name: "국립과천과학관 대형버스 전용 주차장 (동주차장 방면)",
          detail: "45인승 대형 전세버스 다수 동시 주차 가능, 단체 승하차 구역과 중앙홀 보행로 분리",
          distanceOrNote: "중앙홀 정문까지 도보 약 3~5분 (평지)",
        },
        {
          name: "단체 승하차 안전 대기 광장",
          detail: "차량 진입로와 분리된 보행자 광장에서 학급별 2열 정렬 후 입장 가능",
          distanceOrNote: "우천 시 중앙홀 처마 하부 대기 가능",
        },
      ],
      nearbyRestaurants: [
        {
          name: "국립과천과학관 내 단체 도시락 식사 구역 (실내·야외)",
          detail: "도시락 지참 학교 단체가 우천 여부와 관계없이 사전 예약/안내에 따라 이용 가능",
          distanceOrNote: "전시관 내부·인접 이동 2분 이내",
        },
        {
          name: "과학관 푸드코트 및 인근 서울대공원역 주변 단체 식당가",
          detail: "단체식당 전환 시 사전 예약 필수, 좌석 분리 배정 가능 여부 확인 필요",
          distanceOrNote: "도보 5~10분권",
        },
      ],
      emergencyHospitals: [
        {
          name: "한림대학교성심병원 (권역응급의료센터)",
          detail: "경기도 안양시 동안구 관평로170번길 22 / 24시간 소아·외상 응급 진료 가능",
          distanceOrNote: "차량 약 12~15분 (약 5.8km)",
        },
        {
          name: "과천시 보건소",
          detail: "경기도 과천시 관문로 69 / 경증 처치 및 지역 보건 연계",
          distanceOrNote: "차량 약 7~10분 (약 3.0km)",
        },
      ],
      restroomsAndAccessibility:
        "상설전시관 각 층 중앙·양측에 남녀 학생 화장실 및 장애인 화장실 완비. 엘리베이터 및 경사로가 전 구역 연결되어 있어 휠체어·보조기구 이용 학생도 안전하게 이동 가능하며, 1층 안내데스크 인근 의무실 운영.",
      preTripChecklist: [
        "전세버스 운수업체 계약서, 차량 보험 가입증명서 및 운전자 적격 여부 사전 확인",
        "출발 당일 전세버스 운전자 음주 여부 측정 및 차량 소화기·비상망치·안전띠 작동 점검",
        "학생 사전 안전교육 실시(차량 승하차, 비상탈출 방법, 다중이용시설 화재 대피, 미아 발생 시 대처)",
        "건강 조사서 기반 알레르기·천식·멀미·기저질환 학생 명단 인솔교사 전원 공유(개인정보 유출 방지)",
        "국립과천과학관 단체 관람 및 도시락 식사 공간 사전 예약 확정서 출력·지참",
        "구급약품, 비상연락망 카드, 학급별 식별 표식(목걸이 또는 손목띠) 준비 완료",
      ],
      rainyDayPlan:
        "국립과천과학관의 주요 전시관(과학탐구관·기초과학관·첨단기술관·자연사관)이 모두 실내에 위치하므로 우천·황사·미세먼지 경보 발령 시에도 정상 운영함. 야외 공룡공원·생태공원 일정은 실내 천체투영관·체험 부스로 대체하고, 도시락은 실내 단체 식사 공간으로 배정받음.",
      emergencyContacts: [
        { label: "화재·응급구조 (119)", number: "119" },
        { label: "긴급 경찰신고 (112)", number: "112" },
        { label: "응급의료정보 안내", number: "119 (구 1339 통합)" },
        { label: "국립과천과학관 대표안내", number: "02-3677-1500" },
      ],
    },
    budgetItems,
    roundUpTo100: true,
    busAssignments: generateDefaultBusAssignments(
      form.studentCount,
      form.teacherCount,
      4,
      form.grade
    ),
    parentNotice: {
      headline: "2026학년도 5학년 현장체험학습 실시 안내 및 참가 동의서",
      greeting:
        "학부모님 안녕하십니까? 깊어가는 가을을 맞이하여 5학년 학생들이 교과서 속 과학 원리를 직접 보고 체험하며 탐구심을 키울 수 있도록 국립과천과학관 현장체험학습을 실시하고자 합니다. 모든 활동은 학생 안전을 최우선으로 철저히 준비하겠사오니 아래 일정을 확인하시고 참가 동의서를 기한 내에 제출해 주시기 바랍니다.",
      summaryItems: [
        { label: "일시", value: "2026년 10월 15일(목) 08:50 ~ 15:30" },
        { label: "장소", value: "국립과천과학관 (경기도 과천시 상하벌로 110)" },
        { label: "대상", value: "5학년 학생 120명 (인솔교사 6명 동행)" },
        { label: "교통편", value: "전세버스 4대 (45인승, 전 좌석 안전띠 및 안전점검 완료)" },
        { label: "예상 경비", value: "1인당 약 23,200원 (수익자부담경비, 학교지원금 제외·추후 정산 확정)" },
        { label: "식사", value: "개인 도시락 및 마실 물 지참 (실내 단체 식사 구역 이용)" },
      ],
      preparationItems: [
        "개인 도시락, 돗자리(작은 크기), 마실 물(텀블러), 물티슈·휴지",
        "필기도구, 작은 배낭(양손이 자유롭도록 착용)",
        "활동하기 편한 복장과 운동화, 얇은 겉옷",
        "개인 상비약(멀미약이 필요한 학생은 출발 30분 전 사전 복용)",
      ],
      safetyNotice:
        "출발 전 전세버스 안전점검과 운전자 음주측정을 의무 실시하며, 인솔교사 및 보건 담당 교사가 전 일정을 동행합니다. 음식 알레르기, 멀미, 특이 건강 상태가 있는 학생은 아래 동의서 특이사항란에 꼭 기재해 주시기 바랍니다. 우천 시에도 실내 전시관 중심으로 안전하게 운영됩니다.",
      consentDeadline: "2026년 10월 8일(목)까지 담임교사에게 제출",
      mobileAlertText: `[한빛초등학교 5학년 현장체험학습 안내]
• 일시: 2026.10.15.(목) 08:50~15:30
• 장소: 국립과천과학관 (전세버스 4대 이동)
• 준비물: 개인 도시락, 물, 필기도구, 편한 복장·운동화
• 예상 경비: 1인당 약 23,200원 (학교지원금 제외, 추후 확정 안내)
• 우천 시에도 실내 전시관 중심으로 정상 운영합니다.
※ 배부된 가정통신문 하단 참가 동의서를 10월 8일(목)까지 제출해 주세요.`,
    },
    citations: {
      maps: [
        {
          name: "국립과천과학관 (National Science Museum Gwacheon)",
          url: "https://maps.google.com/?q=%EA%B5%AD%EB%A6%BD%EA%B3%BC%EC%B2%9C%EA%B3%BC%ED%95%99%EA%B4%80",
        },
        {
          name: "한림대학교성심병원 권역응급의료센터",
          url: "https://maps.google.com/?q=%ED%95%9C%EB%A6%BC%EB%8C%80%ED%95%99%EA%B5%90%EC%84%B1%EC%8B%AC%EB%B3%91%EC%9B%90",
        },
        {
          name: "과천시 보건소",
          url: "https://maps.google.com/?q=%EA%B3%BC%EC%B2%9C%EC%8B%9C%EB%B3%B4%EA%B1%B4%EC%86%8C",
        },
      ],
      search: [
        {
          title: "국립과천과학관 공식 홈페이지 — 관람 안내 및 단체 예약",
          url: "https://www.sciencecenter.go.kr/",
          citedText: "상설전시관 운영시간 09:30~17:30, 매주 월요일 휴관, 초등학생 20인 이상 단체 할인",
        },
      ],
    },
  };
}
