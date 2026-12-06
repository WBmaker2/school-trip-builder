import { useMemo, useState } from "react";
import {
  Building2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flag,
  Hospital,
  Map as MapIcon,
  MapPin,
  Route,
  Utensils,
  WifiOff,
} from "lucide-react";
import type { FieldTripPlan } from "../types/fieldTrip";

interface CourseRouteMapProps {
  plan: FieldTripPlan;
  isOnline: boolean;
}

interface RouteNode {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  query: string;
  kind: "origin" | "venue" | "waypoint" | "support" | "emergency";
}

export function CourseRouteMap({ plan, isOnline }: CourseRouteMapProps) {
  const [mapExpanded, setMapExpanded] = useState(false);

  const nodes = useMemo<RouteNode[]>(() => {
    const list: RouteNode[] = [];
    const originLabel =
      plan.meta.departureRegion?.trim() ||
      plan.meta.schoolName?.trim() ||
      "출발 학교";

    list.push({
      id: "origin",
      badge: "출발",
      title: originLabel,
      subtitle: `${plan.meta.startTime} 출발 (버스 ${plan.meta.busCount}대)`,
      query: originLabel,
      kind: "origin",
    });

    list.push({
      id: "primary-venue",
      badge: "1코스",
      title: plan.meta.placeName,
      subtitle: plan.safety.venueAddress || "대표 체험학습 장소",
      query: plan.meta.placeName,
      kind: "venue",
    });

    (plan.meta.waypoints ?? [])
      .filter((w) => w.placeName.trim().length > 0)
      .forEach((wp, idx) => {
        list.push({
          id: `wp-${wp.id || idx}`,
          badge:
            (plan.meta.tripDays ?? 1) > 1
              ? `${wp.day}일차·${idx + 2}코스`
              : `${idx + 2}코스`,
          title: wp.placeName,
          subtitle: "연계 경유지",
          query: wp.placeName,
          kind: "waypoint",
        });
      });

    if (plan.safety.overnightSafety?.accommodationName?.trim()) {
      list.push({
        id: "accommodation",
        badge: "숙소",
        title: plan.safety.overnightSafety.accommodationName.trim(),
        subtitle: `점호 ${plan.safety.overnightSafety.curfewTime || "22:00"}`,
        query: plan.safety.overnightSafety.accommodationName.trim(),
        kind: "support",
      });
    } else if (plan.safety.nearbyRestaurants[0]?.name) {
      list.push({
        id: "restaurant",
        badge: "식사",
        title: plan.safety.nearbyRestaurants[0].name,
        subtitle:
          plan.safety.nearbyRestaurants[0].distanceOrNote || "단체 식사 공간",
        query: `${plan.meta.placeName} ${plan.safety.nearbyRestaurants[0].name}`,
        kind: "support",
      });
    }

    if (plan.safety.emergencyHospitals[0]?.name) {
      list.push({
        id: "emergency",
        badge: "응급실",
        title: plan.safety.emergencyHospitals[0].name,
        subtitle:
          plan.safety.emergencyHospitals[0].distanceOrNote ||
          "최단거리 응급의료기관",
        query: plan.safety.emergencyHospitals[0].name,
        kind: "emergency",
      });
    }

    return list;
  }, [plan]);

  const [focusedQuery, setFocusedQuery] = useState<string>(plan.meta.placeName);
  const activeQuery =
    nodes.some((n) => n.query === focusedQuery)
      ? focusedQuery
      : plan.meta.placeName;

  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    activeQuery
  )}&z=14&output=embed`;

  const getNodeStyle = (kind: RouteNode["kind"]) => {
    switch (kind) {
      case "origin":
        return "border-slate-300 bg-slate-50 text-slate-800";
      case "venue":
        return "border-[#1D4ED8]/50 bg-blue-50/70 text-[#1E3A8A]";
      case "waypoint":
        return "border-indigo-200 bg-indigo-50/60 text-indigo-900";
      case "support":
        return "border-emerald-200 bg-emerald-50/60 text-emerald-900";
      case "emergency":
        return "border-red-300 bg-red-50/70 text-red-900";
    }
  };

  const renderNodeIcon = (kind: RouteNode["kind"]) => {
    switch (kind) {
      case "origin":
        return <Flag className="h-3.5 w-3.5 shrink-0 text-slate-600" aria-hidden="true" />;
      case "venue":
        return <MapPin className="h-3.5 w-3.5 shrink-0 text-[#1E3A8A]" aria-hidden="true" />;
      case "waypoint":
        return <Route className="h-3.5 w-3.5 shrink-0 text-indigo-700" aria-hidden="true" />;
      case "support":
        return plan.safety.overnightSafety ? (
          <Building2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
        ) : (
          <Utensils className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
        );
      case "emergency":
        return <Hospital className="h-3.5 w-3.5 shrink-0 text-red-700" aria-hidden="true" />;
    }
  };

  return (
    <section
      aria-labelledby="course-route-map-heading"
      data-testid="course-route-map"
      className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Route className="h-4 w-4 text-[#1E3A8A]" aria-hidden="true" />
          <h3
            id="course-route-map-heading"
            className="text-sm font-bold text-slate-900"
          >
            코스·응급실 시각 동선 다이어그램
          </h3>
          <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
            오프라인 지원
          </span>
        </div>

        <button
          type="button"
          data-testid="toggle-map-preview-btn"
          aria-expanded={mapExpanded}
          onClick={() => setMapExpanded((prev) => !prev)}
          className="no-print inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1E3A8A] transition-colors hover:bg-blue-50"
        >
          <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{mapExpanded ? "지도 미리보기 접기" : "지도 미리보기 펼치기"}</span>
          {mapExpanded ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Offline-safe connected route node track */}
      <ol className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {nodes.map((node, index) => (
          <li key={node.id} className="relative flex">
            <a
              href={`https://maps.google.com/?q=${encodeURIComponent(node.query)}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setFocusedQuery(node.query)}
              className={`flex w-full flex-col justify-between rounded-lg border p-3 transition-shadow hover:shadow-sm ${getNodeStyle(
                node.kind
              )}`}
            >
              <div>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide">
                    {renderNodeIcon(node.kind)}
                    <span>
                      {index + 1}. {node.badge}
                    </span>
                  </span>
                  <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
                </div>
                <p className="mt-1.5 line-clamp-1 text-xs font-bold">
                  {node.title}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[11px] opacity-80">
                  {node.subtitle}
                </p>
              </div>
              <span className="mt-2 inline-block text-[10px] font-semibold opacity-75">
                <span translate="no" className="whitespace-nowrap">
                  Google Maps
                </span>{" "}
                위치 열기 →
              </span>
            </a>
          </li>
        ))}
      </ol>

      {/* Collapsible Online Map Preview */}
      {mapExpanded && (
        <div
          data-testid="map-preview-panel"
          className="no-print mt-4 space-y-2.5 rounded-lg border border-slate-200 bg-white p-3"
        >
          {isOnline ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {nodes.map((node) => (
                    <button
                      key={`focus-${node.id}`}
                      type="button"
                      onClick={() => setFocusedQuery(node.query)}
                      className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                        activeQuery === node.query
                          ? "border-[#1D4ED8] bg-[#1E3A8A] text-white"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {node.badge}: {node.title}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-slate-500">
                  지도 제공:{" "}
                  <span translate="no" className="whitespace-nowrap font-semibold">
                    Google Maps
                  </span>
                </span>
              </div>
              <div className="overflow-hidden rounded-lg border border-slate-200">
                <iframe
                  title={`${activeQuery} 위치 지도 미리보기`}
                  src={embedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-64 w-full border-0 sm:h-72"
                />
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-3 text-xs text-amber-900">
              <WifiOff className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <span>
                현재 오프라인 상태이므로 실시간 지도 타일을 불러올 수 없습니다. 상단의 코스 동선
                다이어그램과 응급실 정보는 오프라인에서도 계속 확인할 수 있습니다.
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
