import { useState } from "react";
import {
  Bus,
  CheckSquare,
  CloudRain,
  CloudSun,
  ExternalLink,
  Hospital,
  MapPin,
  Moon,
  Navigation,
  Phone,
  Search,
  Square,
  Utensils,
} from "lucide-react";
import type { FieldTripPlan } from "../../types/fieldTrip";
import { CourseRouteMap } from "../CourseRouteMap";

interface SafetyManualTabProps {
  plan: FieldTripPlan;
  isOnline: boolean;
  onChangePlan: (updater: (prev: FieldTripPlan) => FieldTripPlan) => void;
}

export function SafetyManualTab({
  plan,
  isOnline,
  onChangePlan,
}: SafetyManualTabProps) {
  const [checkedIndices, setCheckedIndices] = useState<Set<number>>(new Set());

  const toggleCheck = (idx: number) => {
    setCheckedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const updateSafety = (patch: Partial<FieldTripPlan["safety"]>) => {
    onChangePlan((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      safety: { ...prev.safety, ...patch },
    }));
  };

  return (
    <div className="a4-document-sheet mx-auto max-w-[920px] space-y-7 p-6 sm:p-9">
      {/* Header */}
      <header className="border-b-2 border-[#1E3A8A] pb-4">
        <h2 className="text-lg font-bold text-slate-950">
          {plan.meta.placeName} 현장 안전·응급 대응 매뉴얼
        </h2>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-700">
          <MapPin className="h-4 w-4 shrink-0 text-[#1E3A8A]" aria-hidden="true" />
          <span>{plan.safety.venueAddress}</span>
        </p>

        {/* Quick Directions & Weather Links */}
        <div className="no-print mt-3 flex flex-wrap gap-2">
          <a
            href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
              plan.meta.departureRegion || plan.meta.schoolName || "서울"
            )}&destination=${encodeURIComponent(
              plan.meta.placeName
            )}&travelmode=driving`}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="directions-venue-link"
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-semibold text-[#1E3A8A] transition-colors hover:bg-blue-100"
          >
            <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              <span translate="no" className="whitespace-nowrap">
                Google Maps
              </span>{" "}
              길찾기 (출발지 → 체험장소)
            </span>
            <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
          </a>

          {plan.safety.emergencyHospitals[0] && (
            <a
              href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
                plan.meta.placeName
              )}&destination=${encodeURIComponent(
                plan.safety.emergencyHospitals[0].name
              )}&travelmode=driving`}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="directions-er-link"
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50/70 px-3 py-1.5 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100"
            >
              <Hospital className="h-3.5 w-3.5" aria-hidden="true" />
              <span>최단거리 응급실 길찾기</span>
              <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
            </a>
          )}

          <a
            href={`https://www.weather.go.kr/w/index.do`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
          >
            <CloudSun className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
            <span>기상청 날씨·미세먼지 확인</span>
            <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
          </a>
        </div>
      </header>

      {/* Course Route & Emergency Visualization Diagram + Online Map Toggle */}
      <CourseRouteMap plan={plan} isOnline={isOnline} />

      {/* Maps-grounded logistics section */}
      <section aria-labelledby="maps-logistics-heading" className="space-y-4">
        <h3 id="maps-logistics-heading" className="text-[15px] font-bold text-[#1E3A8A]">
          1. 공간·주차·식당·응급의료기관 조사 결과
        </h3>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Bus Parking */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Bus className="h-4 w-4 text-[#1E3A8A]" aria-hidden="true" />
              <h4>대형버스 주차 및 안전 승하차 구역</h4>
            </div>
            <ul className="mt-3 space-y-2.5 text-xs">
              {plan.safety.busParking.length > 0 ? (
                plan.safety.busParking.map((pt, idx) => (
                  <li key={idx} className="border-t border-slate-200/80 pt-2 first:border-t-0 first:pt-0">
                    <p className="font-semibold text-slate-900">{pt.name}</p>
                    <p className="mt-0.5 leading-relaxed text-slate-600">{pt.detail}</p>
                    {pt.distanceOrNote && (
                      <p className="mt-0.5 font-medium text-[#1E3A8A]">{pt.distanceOrNote}</p>
                    )}
                  </li>
                ))
              ) : (
                <li className="text-slate-500">사전 답사 시 대형버스 승하차 위치 확인 필요</li>
              )}
            </ul>
          </div>

          {/* Emergency Hospitals */}
          <div className="rounded-lg border border-red-200/80 bg-red-50/40 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-red-950">
              <Hospital className="h-4 w-4 text-red-700" aria-hidden="true" />
              <h4>최단거리 응급실·종합병원</h4>
            </div>
            <ul className="mt-3 space-y-2.5 text-xs">
              {plan.safety.emergencyHospitals.length > 0 ? (
                plan.safety.emergencyHospitals.map((pt, idx) => (
                  <li key={idx} className="border-t border-red-200/60 pt-2 first:border-t-0 first:pt-0">
                    <p className="font-semibold text-red-950">{pt.name}</p>
                    <p className="mt-0.5 leading-relaxed text-slate-700">{pt.detail}</p>
                    {pt.distanceOrNote && (
                      <p className="mt-0.5 font-semibold text-red-700">{pt.distanceOrNote}</p>
                    )}
                  </li>
                ))
              ) : (
                <li className="text-slate-600">인근 종합병원 응급실 사전 확인 필요</li>
              )}
            </ul>
          </div>

          {/* Group Restaurants */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Utensils className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <h4>단체 식사 공간 및 인근 식당</h4>
            </div>
            <ul className="mt-3 space-y-2.5 text-xs">
              {plan.safety.nearbyRestaurants.length > 0 ? (
                plan.safety.nearbyRestaurants.map((pt, idx) => (
                  <li key={idx} className="border-t border-slate-200/80 pt-2 first:border-t-0 first:pt-0">
                    <p className="font-semibold text-slate-900">{pt.name}</p>
                    <p className="mt-0.5 leading-relaxed text-slate-600">{pt.detail}</p>
                    {pt.distanceOrNote && (
                      <p className="mt-0.5 font-medium text-emerald-800">{pt.distanceOrNote}</p>
                    )}
                  </li>
                ))
              ) : (
                <li className="text-slate-500">도시락 식사 구역 또는 단체 식당 사전 확인 필요</li>
              )}
            </ul>
          </div>

          {/* Restrooms & Accessibility */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <h4 className="text-sm font-bold text-slate-900">화장실 및 편의·이동약자 시설</h4>
            <textarea
              aria-label="화장실 및 편의시설 안내"
              rows={4}
              value={plan.safety.restroomsAndAccessibility}
              onChange={(e) =>
                updateSafety({ restroomsAndAccessibility: e.target.value })
              }
              className="inline-edit-field mt-2 w-full rounded px-2 py-1 text-xs leading-relaxed text-slate-700"
            />
          </div>
        </div>

        {/* MANDATORY Google Maps Grounding Attribution Block (immediately follows Maps-grounded content) */}
        <div
          className="maps-attribution rounded-lg border border-blue-200/80 bg-blue-50/50 px-4 py-3"
          data-testid="google-maps-attribution"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-800">
            <span>
              출처:{" "}
              <span translate="no" className="whitespace-nowrap font-bold text-[#1E3A8A]">
                Google Maps
              </span>
            </span>
            <span className="text-[11px] font-normal text-slate-500">
              장소 링크를 클릭하면 실제 위치·주차 동선을 바로 확인할 수 있습니다.
            </span>
          </div>
          {plan.citations.maps.length > 0 ? (
            <ul className="mt-2 flex flex-wrap gap-2">
              {plan.citations.maps.map((c) => (
                <li key={c.url}>
                  <a
                    href={c.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-white px-2.5 py-1 text-xs font-medium text-[#1D4ED8] transition-colors hover:border-[#1D4ED8] hover:bg-blue-50"
                  >
                    <span>{c.name}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-[11px] text-slate-600">
              확인된 개별 장소 링크가 반환되지 않았습니다.{" "}
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(plan.meta.placeName)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#1D4ED8] underline"
              >
                {plan.meta.placeName} 지도에서 열기
              </a>
            </p>
          )}
        </div>
      </section>

      {/* Search-grounded venue operation & reservation info */}
      <section aria-labelledby="venue-ops-heading" className="space-y-3">
        <h3 id="venue-ops-heading" className="text-[15px] font-bold text-[#1E3A8A]">
          2. 최신 입장료·운영·단체 예약 확인 (웹 검색 근거)
        </h3>
        <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs">
          <dl className="grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-slate-500">공식 운영시간</dt>
              <dd className="mt-0.5 text-slate-900">{plan.venueSummary.operatingHours}</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-500">정기 휴무일</dt>
              <dd className="mt-0.5 text-slate-900">{plan.venueSummary.closedDays}</dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-500">단체 입장료·교사 무료 여부</dt>
              <dd className="mt-0.5 text-slate-900">
                {plan.venueSummary.studentFeeNote} (인솔교사{" "}
                {plan.venueSummary.teacherFreeAdmission ? "무료 적용" : "유료/별도 확인"})
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-500">단체 사전 예약</dt>
              <dd className="mt-0.5 text-slate-900">
                {plan.venueSummary.reservationMethod}
                {plan.venueSummary.reservationUrl && (
                  <>
                    {" "}
                    <a
                      href={plan.venueSummary.reservationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-semibold text-[#1D4ED8] underline"
                    >
                      공식 사이트
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </>
                )}
              </dd>
            </div>
          </dl>

          {/* Google Search Citations */}
          <div className="mt-4 border-t border-slate-200 pt-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Search className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>웹 검색 원문 출처 (Google Search)</span>
            </div>
            {plan.citations.search.length > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {plan.citations.search.map((c) => (
                  <li key={c.url} className="text-xs">
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline"
                    >
                      <span>{c.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                    {c.citedText && (
                      <p className="mt-0.5 text-[11px] text-slate-500">“{c.citedText}”</p>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[11px] text-slate-500">
                최종 결재 전 공식 홈페이지 공지사항에서 당일 요금·휴관일을 재확인하세요.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Rainy day plan */}
      <section className="space-y-2">
        <div className="flex items-center gap-2">
          <CloudRain className="h-4 w-4 text-[#1E3A8A]" aria-hidden="true" />
          <h3 className="text-[15px] font-bold text-[#1E3A8A]">
            3. 우천 및 미세먼지 비상 대책
          </h3>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              plan.venueSummary.indoorAvailableOnRain
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {plan.venueSummary.indoorAvailableOnRain ? "실내 운영 가능" : "야외 비중 높음 · 대체지 검토"}
          </span>
        </div>
        <textarea
          aria-label="우천 및 미세먼지 대책"
          rows={3}
          value={plan.safety.rainyDayPlan}
          onChange={(e) => updateSafety({ rainyDayPlan: e.target.value })}
          className="inline-edit-field w-full rounded-lg border border-slate-200 bg-slate-50/50 p-3 text-sm leading-relaxed text-slate-800"
        />
      </section>

      {/* Overnight Safety Manual (1박 2일 / 2박 3일) */}
      {plan.safety.overnightSafety && (
        <section className="space-y-2.5 rounded-lg border border-indigo-200 bg-indigo-50/40 p-4">
          <div className="flex items-center gap-2">
            <Moon className="h-4 w-4 text-indigo-700" aria-hidden="true" />
            <h3 className="text-[15px] font-bold text-indigo-950">
              숙박형 야간 생활지도 및 화재 대피 매뉴얼
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div>
              <label className="block font-semibold text-indigo-900">지정 숙소명</label>
              <input
                type="text"
                value={plan.safety.overnightSafety.accommodationName}
                onChange={(e) =>
                  updateSafety({
                    overnightSafety: {
                      ...plan.safety.overnightSafety!,
                      accommodationName: e.target.value,
                    },
                  })
                }
                className="inline-edit-field mt-1 w-full rounded border border-indigo-200 bg-white px-2.5 py-1.5 text-slate-900"
              />
            </div>
            <div>
              <label className="block font-semibold text-indigo-900">점호 및 취침 시각</label>
              <input
                type="text"
                value={plan.safety.overnightSafety.curfewTime}
                onChange={(e) =>
                  updateSafety({
                    overnightSafety: {
                      ...plan.safety.overnightSafety!,
                      curfewTime: e.target.value,
                    },
                  })
                }
                className="inline-edit-field mt-1 w-full rounded border border-indigo-200 bg-white px-2.5 py-1.5 text-slate-900"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-indigo-900">야간 순찰 및 생활지도 계획</label>
              <textarea
                rows={2}
                value={plan.safety.overnightSafety.nightPatrolPlan}
                onChange={(e) =>
                  updateSafety({
                    overnightSafety: {
                      ...plan.safety.overnightSafety!,
                      nightPatrolPlan: e.target.value,
                    },
                  })
                }
                className="inline-edit-field mt-1 w-full rounded border border-indigo-200 bg-white px-2.5 py-1.5 leading-relaxed text-slate-800"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold text-indigo-900">화재 및 비상 대피 요령</label>
              <textarea
                rows={2}
                value={plan.safety.overnightSafety.fireEvacuationNote}
                onChange={(e) =>
                  updateSafety({
                    overnightSafety: {
                      ...plan.safety.overnightSafety!,
                      fireEvacuationNote: e.target.value,
                    },
                  })
                }
                className="inline-edit-field mt-1 w-full rounded border border-indigo-200 bg-white px-2.5 py-1.5 leading-relaxed text-slate-800"
              />
            </div>
          </div>
        </section>
      )}

      {/* Pre-trip checklist */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-[15px] font-bold text-[#1E3A8A]">
            4. 출발 전 안전점검 체크리스트
          </h3>
          <span className="no-print text-xs font-medium tabular-nums text-slate-500">
            확인 완료 {checkedIndices.size} / {plan.safety.preTripChecklist.length}
          </span>
        </div>
        <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
          {plan.safety.preTripChecklist.map((item, idx) => {
            const isChecked = checkedIndices.has(idx);
            return (
              <li key={idx}>
                <button
                  type="button"
                  onClick={() => toggleCheck(idx)}
                  className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-slate-50"
                >
                  {isChecked ? (
                    <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  )}
                  <span
                    className={
                      isChecked
                        ? "text-slate-400 line-through"
                        : "leading-relaxed text-slate-800"
                    }
                  >
                    {item}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Emergency contacts */}
      <section className="space-y-2">
        <div className="flex items-center gap-2">
          <Phone className="h-4 w-4 text-[#1E3A8A]" aria-hidden="true" />
          <h3 className="text-[15px] font-bold text-[#1E3A8A]">5. 공용 비상 연락망</h3>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {plan.safety.emergencyContacts.map((c, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5"
            >
              <p className="text-[11px] font-medium text-slate-500">{c.label}</p>
              <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-900">
                {c.number}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
