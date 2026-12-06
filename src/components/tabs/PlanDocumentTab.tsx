import { Plus, Trash2 } from "lucide-react";
import { calculateBudgetSummary, formatKrw } from "../../services/budgetCalculator";
import { getTripDays, type FieldTripPlan, type ScheduleItem } from "../../types/fieldTrip";

interface PlanDocumentTabProps {
  plan: FieldTripPlan;
  onChangePlan: (updater: (prev: FieldTripPlan) => FieldTripPlan) => void;
}

const GA_NA_DA = ["가", "나", "다", "라", "마", "바", "사", "아", "자", "차"];

export function PlanDocumentTab({ plan, onChangePlan }: PlanDocumentTabProps) {
  const summary = calculateBudgetSummary(
    plan.budgetItems,
    plan.meta.studentCount,
    plan.meta.teacherCount,
    plan.roundUpTo100
  );

  const tripDays = plan.meta.tripDays ?? getTripDays(plan.meta.tripDuration);
  const waypoints = plan.meta.waypoints ?? [];
  const placeDisplay =
    waypoints.length > 0
      ? `${plan.meta.placeName} 외 ${waypoints.length}곳 (${waypoints.map((w) => w.placeName).join(", ")})`
      : plan.meta.placeName;

  const approvalLine = plan.approvalLine ?? "4step";
  const approvalRoles =
    approvalLine === "3step"
      ? ["담당", "교감", "교장"]
      : approvalLine === "4step"
        ? ["담당", "부장", "교감", "교장"]
        : [];

  const updateDocument = (patch: Partial<FieldTripPlan["document"]>) => {
    onChangePlan((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      document: { ...prev.document, ...patch },
    }));
  };

  const updatePolicy = (idx: number, value: string) => {
    const next = [...plan.document.policies];
    next[idx] = value;
    updateDocument({ policies: next });
  };

  const addPolicy = () => {
    updateDocument({
      policies: [...plan.document.policies, "새 운영 방침을 입력하세요."],
    });
  };

  const removePolicy = (idx: number) => {
    updateDocument({
      policies: plan.document.policies.filter((_, i) => i !== idx),
    });
  };

  const updateEffect = (idx: number, value: string) => {
    const next = [...plan.document.expectedEffects];
    next[idx] = value;
    updateDocument({ expectedEffects: next });
  };

  const updateScheduleRow = (id: string, patch: Partial<ScheduleItem>) => {
    onChangePlan((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      schedule: prev.schedule.map((row) =>
        row.id === id ? { ...row, ...patch } : row
      ),
    }));
  };

  const addScheduleRow = () => {
    const lastDay = plan.schedule[plan.schedule.length - 1]?.day ?? 1;
    const newRow: ScheduleItem = {
      id: `sch-${Date.now()}`,
      day: Math.min(tripDays, lastDay),
      timeRange: "00:00 ~ 00:00",
      activity: "추가 활동 내용",
      location: plan.meta.placeName,
      leadRole: "담임교사",
      safetyNote: "인원 점검 및 안전 수칙 준수",
    };
    onChangePlan((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      schedule: [...prev.schedule, newRow],
    }));
  };

  const removeScheduleRow = (id: string) => {
    onChangePlan((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      schedule: prev.schedule.filter((row) => row.id !== id),
    }));
  };

  const updateStaffRoleCount = (id: string, assignedCount: number) => {
    onChangePlan((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      staffRoles: prev.staffRoles.map((r) =>
        r.id === id ? { ...r, assignedCount: Math.max(0, assignedCount) } : r
      ),
    }));
  };

  return (
    <article className="a4-document-sheet mx-auto max-w-[920px] p-6 sm:p-9">
      {/* Official document title header + Approval Box */}
      <header className="border-b-2 border-[#1E3A8A] pb-5">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-slate-700">
              {plan.meta.schoolName || "○○학교"} 내부결재 기안 붙임서식
            </span>
            <span className="no-print ml-2 rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
              항목 클릭 시 바로 편집
            </span>
          </div>

          {approvalRoles.length > 0 && (
            <div
              className="overflow-hidden rounded border border-slate-400 text-[11px]"
              aria-label="공문 결재란"
            >
              <table className="border-collapse">
                <tbody>
                  <tr className="border-b border-slate-400 bg-slate-100">
                    <th
                      rowSpan={2}
                      className="w-6 border-r border-slate-400 px-1 py-1 text-center font-bold leading-tight text-slate-700"
                    >
                      결<br />재
                    </th>
                    {approvalRoles.map((role) => (
                      <th
                        key={role}
                        className="w-13 border-r border-slate-400 px-1.5 py-0.5 text-center font-semibold text-slate-700 last:border-r-0"
                      >
                        {role}
                      </th>
                    ))}
                  </tr>
                  <tr>
                    {approvalRoles.map((role) => (
                      <td
                        key={role}
                        className="h-9 border-r border-slate-400 bg-white last:border-r-0"
                      />
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>

        <input
          type="text"
          aria-label="공문 제목"
          value={plan.document.title}
          onChange={(e) => updateDocument({ title: e.target.value })}
          className="inline-edit-field w-full rounded px-1 py-1 text-center text-lg font-bold tracking-tight text-slate-950 sm:text-xl"
        />

        {/* Compact official metadata summary table */}
        <div className="mt-5 overflow-x-auto rounded-md border border-slate-300">
          <table className="w-full min-w-[460px] border-collapse text-xs">
            <tbody>
              <tr className="border-b border-slate-300">
                <th
                  scope="row"
                  className="w-24 bg-slate-100 px-3 py-2 text-center font-semibold text-slate-700 sm:w-28"
                >
                  체험 일시
                </th>
                <td className="border-r border-slate-300 px-3 py-2 tabular-nums text-slate-900">
                  {plan.meta.tripDate} [{plan.meta.tripDuration ?? "당일"}] (
                  {plan.meta.startTime} ~ {plan.meta.endTime})
                </td>
                <th
                  scope="row"
                  className="w-24 bg-slate-100 px-3 py-2 text-center font-semibold text-slate-700 sm:w-28"
                >
                  체험 장소
                </th>
                <td className="px-3 py-2 font-medium text-slate-900">
                  {placeDisplay}
                </td>
              </tr>
              <tr className="border-b border-slate-300">
                <th
                  scope="row"
                  className="bg-slate-100 px-3 py-2 text-center font-semibold text-slate-700"
                >
                  참가 인원
                </th>
                <td className="border-r border-slate-300 px-3 py-2 tabular-nums text-slate-900">
                  총 {plan.meta.studentCount + plan.meta.teacherCount}명 (학생{" "}
                  {plan.meta.studentCount}명, 인솔교사 {plan.meta.teacherCount}명)
                </td>
                <th
                  scope="row"
                  className="bg-slate-100 px-3 py-2 text-center font-semibold text-slate-700"
                >
                  이동·식사
                </th>
                <td className="px-3 py-2 text-slate-900">
                  전세버스 {plan.meta.busCount}대 / {plan.meta.mealOption}
                </td>
              </tr>
              <tr>
                <th
                  scope="row"
                  className="bg-slate-100 px-3 py-2 text-center font-semibold text-slate-700"
                >
                  운영·휴무
                </th>
                <td className="border-r border-slate-300 px-3 py-2 text-slate-800">
                  {plan.venueSummary.operatingHours} ({plan.venueSummary.closedDays})
                </td>
                <th
                  scope="row"
                  className="bg-slate-100 px-3 py-2 text-center font-semibold text-slate-700"
                >
                  예상 경비
                </th>
                <td className="px-3 py-2 font-semibold tabular-nums text-[#1E3A8A]">
                  1인당 {formatKrw(summary.perStudentCost)} (총{" "}
                  {formatKrw(summary.totalBudget)})
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </header>

      {/* 1. 목적 */}
      <section className="mt-7">
        <h2 className="text-[15px] font-bold text-[#1E3A8A]">1. 목적</h2>
        <div className="mt-2 flex items-start gap-2 pl-2">
          <span className="mt-1.5 shrink-0 text-sm font-semibold text-slate-700">
            가.
          </span>
          <textarea
            aria-label="체험학습 목적"
            rows={2}
            value={plan.document.purpose}
            onChange={(e) => updateDocument({ purpose: e.target.value })}
            className="inline-edit-field w-full rounded px-2 py-1 text-sm leading-relaxed text-slate-800"
          />
        </div>
      </section>

      {/* 2. 운영 방침 */}
      <section className="mt-7">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-bold text-[#1E3A8A]">2. 운영 방침</h2>
          <button
            type="button"
            onClick={addPolicy}
            className="no-print inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            <Plus className="h-3.5 w-3.5" />
            방침 추가
          </button>
        </div>
        <ul className="mt-2 space-y-1.5 pl-2">
          {plan.document.policies.map((policy, idx) => (
            <li key={idx} className="group flex items-start gap-2">
              <span className="mt-1.5 w-5 shrink-0 text-sm font-semibold text-slate-700">
                {GA_NA_DA[idx] ? `${GA_NA_DA[idx]}.` : `${idx + 1})`}
              </span>
              <input
                type="text"
                aria-label={`운영 방침 ${idx + 1}`}
                value={policy}
                onChange={(e) => updatePolicy(idx, e.target.value)}
                className="inline-edit-field flex-1 rounded px-2 py-1 text-sm text-slate-800"
              />
              <button
                type="button"
                onClick={() => removePolicy(idx)}
                aria-label={`운영 방침 ${idx + 1} 삭제`}
                className="no-print mt-1 rounded p-1 text-slate-400 opacity-0 transition-opacity hover:bg-red-50 hover:text-red-600 group-hover:opacity-100 focus:opacity-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* 3. 세부 추진 일정 */}
      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 id="schedule-table-heading" className="text-[15px] font-bold text-[#1E3A8A]">
            3. 세부 추진 일정 {tripDays > 1 ? `(${plan.meta.tripDuration})` : ""}
          </h2>
          <button
            type="button"
            onClick={addScheduleRow}
            className="no-print inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
          >
            <Plus className="h-3.5 w-3.5" />
            일정 행 추가
          </button>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="schedule-table-heading"
          className="table-scroll-region mt-2.5 rounded-md border border-slate-300"
        >
          <table className="w-full min-w-[660px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-300 bg-slate-100 text-slate-800">
                {tripDays > 1 && (
                  <th scope="col" className="w-18 border-r border-slate-300 px-2 py-2 text-center font-bold">
                    일차
                  </th>
                )}
                <th scope="col" className="w-28 border-r border-slate-300 px-2.5 py-2 text-center font-bold">
                  시간
                </th>
                <th scope="col" className="border-r border-slate-300 px-2.5 py-2 text-center font-bold">
                  주요 활동 내용
                </th>
                <th scope="col" className="w-32 border-r border-slate-300 px-2.5 py-2 text-center font-bold">
                  장소
                </th>
                <th scope="col" className="w-24 border-r border-slate-300 px-2.5 py-2 text-center font-bold">
                  담당
                </th>
                <th scope="col" className="px-2.5 py-2 text-center font-bold">
                  안전 유의사항
                </th>
                <th scope="col" className="no-print w-9 px-1 py-2 text-center">
                  <span className="sr-only">삭제</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {plan.schedule.map((row) => (
                <tr key={row.id} className="border-b border-slate-200 last:border-b-0">
                  {tripDays > 1 && (
                    <td className="border-r border-slate-200 p-1.5 text-center align-top">
                      <select
                        aria-label="일차"
                        value={row.day ?? 1}
                        onChange={(e) =>
                          updateScheduleRow(row.id, {
                            day: Number(e.target.value) || 1,
                          })
                        }
                        className="inline-edit-field rounded px-1 py-1 text-center font-semibold text-[#1E3A8A]"
                      >
                        {Array.from({ length: tripDays }, (_, d) => d + 1).map((d) => (
                          <option key={d} value={d}>
                            {d}일차
                          </option>
                        ))}
                      </select>
                    </td>
                  )}
                  <td className="border-r border-slate-200 p-1.5 align-top">
                    <input
                      type="text"
                      aria-label="일정 시간"
                      value={row.timeRange}
                      onChange={(e) =>
                        updateScheduleRow(row.id, { timeRange: e.target.value })
                      }
                      className="inline-edit-field w-full rounded px-1.5 py-1 text-center tabular-nums text-slate-800"
                    />
                  </td>
                  <td className="border-r border-slate-200 p-1.5 align-top">
                    <textarea
                      aria-label="활동 내용"
                      rows={2}
                      value={row.activity}
                      onChange={(e) =>
                        updateScheduleRow(row.id, { activity: e.target.value })
                      }
                      className="inline-edit-field w-full rounded px-1.5 py-1 leading-snug text-slate-900"
                    />
                  </td>
                  <td className="border-r border-slate-200 p-1.5 align-top">
                    <input
                      type="text"
                      aria-label="장소"
                      value={row.location}
                      onChange={(e) =>
                        updateScheduleRow(row.id, { location: e.target.value })
                      }
                      className="inline-edit-field w-full rounded px-1.5 py-1 text-center text-slate-800"
                    />
                  </td>
                  <td className="border-r border-slate-200 p-1.5 align-top">
                    <input
                      type="text"
                      aria-label="담당 역할"
                      value={row.leadRole}
                      onChange={(e) =>
                        updateScheduleRow(row.id, { leadRole: e.target.value })
                      }
                      className="inline-edit-field w-full rounded px-1.5 py-1 text-center text-slate-800"
                    />
                  </td>
                  <td className="p-1.5 align-top">
                    <textarea
                      aria-label="안전 유의사항"
                      rows={2}
                      value={row.safetyNote}
                      onChange={(e) =>
                        updateScheduleRow(row.id, { safetyNote: e.target.value })
                      }
                      className="inline-edit-field w-full rounded px-1.5 py-1 leading-snug text-slate-700"
                    />
                  </td>
                  <td className="no-print p-1.5 text-center align-middle">
                    <button
                      type="button"
                      onClick={() => removeScheduleRow(row.id)}
                      aria-label="일정 행 삭제"
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. 인솔교사 역할 분담 */}
      <section className="mt-8">
        <h2 id="staff-role-heading" className="text-[15px] font-bold text-[#1E3A8A]">
          4. 인솔교사 역할 분담
        </h2>
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="staff-role-heading"
          className="table-scroll-region mt-2.5 rounded-md border border-slate-300"
        >
          <table className="w-full min-w-[520px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-300 bg-slate-100 text-slate-800">
                <th scope="col" className="w-36 border-r border-slate-300 px-3 py-2 text-center font-bold">
                  역할 구분
                </th>
                <th scope="col" className="w-24 border-r border-slate-300 px-3 py-2 text-center font-bold">
                  배치 인원
                </th>
                <th scope="col" className="px-3 py-2 text-center font-bold">
                  주요 임무 및 안전 책임
                </th>
              </tr>
            </thead>
            <tbody>
              {plan.staffRoles.map((role) => (
                <tr key={role.id} className="border-b border-slate-200 last:border-b-0">
                  <th
                    scope="row"
                    className="border-r border-slate-200 bg-slate-50/50 px-3 py-2.5 text-center font-semibold text-slate-800"
                  >
                    {role.roleName}
                  </th>
                  <td className="border-r border-slate-200 px-2 py-2 text-center">
                    <div className="inline-flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        aria-label={`${role.roleName} 인원`}
                        value={role.assignedCount}
                        onChange={(e) =>
                          updateStaffRoleCount(
                            role.id,
                            parseInt(e.target.value, 10) || 0
                          )
                        }
                        className="inline-edit-field w-12 rounded px-1 py-0.5 text-right tabular-nums text-slate-900"
                      />
                      <span className="text-slate-600">명</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-slate-700">
                    <ul className="space-y-1">
                      {role.responsibilities.map((resp, idx) => (
                        <li key={idx} className="flex items-start gap-1.5 leading-snug">
                          <span className="text-slate-400">○</span>
                          <span>{resp}</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. 기대 효과 */}
      <section className="mt-8">
        <h2 className="text-[15px] font-bold text-[#1E3A8A]">5. 기대 효과</h2>
        <ul className="mt-2 space-y-1.5 pl-2">
          {plan.document.expectedEffects.map((effect, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="mt-1.5 text-xs text-slate-500">○</span>
              <input
                type="text"
                aria-label={`기대 효과 ${idx + 1}`}
                value={effect}
                onChange={(e) => updateEffect(idx, e.target.value)}
                className="inline-edit-field flex-1 rounded px-2 py-1 text-sm text-slate-800"
              />
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
