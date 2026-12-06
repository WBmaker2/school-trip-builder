import {
  AlertTriangle,
  Bus,
  CheckCircle2,
  Download,
  IdCard,
  Moon,
  RotateCcw,
  Sun,
  Users,
} from "lucide-react";
import {
  generateDefaultBusAssignments,
  summarizeBusAssignments,
} from "../../services/busAssignment";
import { downloadHwpxFile } from "../../services/hwpx/hwpxBuilder";
import type { BusAssignment, FieldTripPlan } from "../../types/fieldTrip";

interface DispatchCheckTabProps {
  plan: FieldTripPlan;
  isDark: boolean;
  onToggleDarkMode: () => void;
  onChangePlan: (updater: (prev: FieldTripPlan) => FieldTripPlan) => void;
  onToast: (message: string) => void;
}

const CHECKPOINT_META: Array<{
  key: keyof BusAssignment["checkpoints"];
  label: string;
  short: string;
}> = [
  { key: "departure", label: "① 학교 출발 전", short: "출발" },
  { key: "arrival", label: "② 현장 도착 후", short: "도착" },
  { key: "lunch", label: "③ 중식·오후 집결", short: "중식" },
  { key: "returnTrip", label: "④ 귀교 출발 전", short: "귀교" },
];

export function DispatchCheckTab({
  plan,
  isDark,
  onToggleDarkMode,
  onChangePlan,
  onToast,
}: DispatchCheckTabProps) {
  const assignments =
    plan.busAssignments && plan.busAssignments.length > 0
      ? plan.busAssignments
      : generateDefaultBusAssignments(
          plan.meta.studentCount,
          plan.meta.teacherCount,
          plan.meta.busCount,
          plan.meta.grade
        );

  const summary = summarizeBusAssignments(assignments);
  const studentDiff = summary.totalAssignedStudents - plan.meta.studentCount;
  const teacherDiff = summary.totalAssignedTeachers - plan.meta.teacherCount;
  const hasMismatch = studentDiff !== 0 || teacherDiff !== 0;

  const setAssignments = (next: BusAssignment[]) => {
    onChangePlan((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      busAssignments: next,
    }));
  };

  const updateBus = (busNumber: number, patch: Partial<BusAssignment>) => {
    setAssignments(
      assignments.map((b) =>
        b.busNumber === busNumber ? { ...b, ...patch } : b
      )
    );
  };

  const toggleCheckpoint = (
    busNumber: number,
    key: keyof BusAssignment["checkpoints"]
  ) => {
    setAssignments(
      assignments.map((b) =>
        b.busNumber === busNumber
          ? {
              ...b,
              checkpoints: {
                ...b.checkpoints,
                [key]: !b.checkpoints[key],
              },
            }
          : b
      )
    );
  };

  const handleAutoDistribute = () => {
    setAssignments(
      generateDefaultBusAssignments(
        plan.meta.studentCount,
        plan.meta.teacherCount,
        plan.meta.busCount,
        plan.meta.grade
      )
    );
    onToast(`전세버스 ${plan.meta.busCount}대에 학생·교사 인원을 균등 배정했습니다.`);
  };

  const handleResetChecks = () => {
    setAssignments(
      assignments.map((b) => ({
        ...b,
        checkpoints: {
          departure: false,
          arrival: false,
          lunch: false,
          returnTrip: false,
        },
      }))
    );
    onToast("당일 인원 점검 체크 상태를 초기화했습니다.");
  };

  const handleDownloadRoster = async () => {
    const filename = await downloadHwpxFile(plan, "bus_roster");
    onToast(`호차별 배차·인원 점검표(${filename}) 다운로드를 시작했습니다.`);
  };

  const handleDownloadSafetyCards = async () => {
    const filename = await downloadHwpxFile(plan, "safety_cards");
    onToast(`학생 미아방지 안전카드 A4 8분할(${filename}) 다운로드를 시작했습니다.`);
  };

  return (
    <div className="mx-auto max-w-[920px] space-y-6">
      {/* Section 1: Bus Roster Editor */}
      <section className="a4-document-sheet p-5 sm:p-8">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1E3A8A] pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-950">
              호차별 배차 및 당일 인원 점검
            </h2>
            <p className="mt-1 text-xs tabular-nums text-slate-600">
              총 {plan.meta.busCount}대 편성 · 계획 인원 학생 {plan.meta.studentCount}명,
              인솔교사 {plan.meta.teacherCount}명 (합계{" "}
              {plan.meta.studentCount + plan.meta.teacherCount}명)
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAutoDistribute}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Users className="h-3.5 w-3.5 text-[#1E3A8A]" />
              자동 균등 배정
            </button>
            <button
              type="button"
              onClick={handleDownloadRoster}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
            >
              <Download className="h-3.5 w-3.5" />
              배차표 .hwpx
            </button>
            <button
              type="button"
              onClick={handleDownloadSafetyCards}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
            >
              <IdCard className="h-3.5 w-3.5" />
              학생 안전카드 (8분할 .hwpx)
            </button>
          </div>
        </header>

        {/* Headcount validation banner */}
        {hasMismatch ? (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              배정 합계(학생 {summary.totalAssignedStudents}명, 교사{" "}
              {summary.totalAssignedTeachers}명)가 전체 계획 인원(학생{" "}
              {plan.meta.studentCount}명, 교사 {plan.meta.teacherCount}명)과 다릅니다.
              호차 인원을 조정하거나 [자동 균등 배정]을 눌러 주세요.
            </span>
          </div>
        ) : (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>
              전 호차 배정 인원 합계가 전체 계획 인원(총{" "}
              {summary.totalAssignedStudents + summary.totalAssignedTeachers}명)과 정확히
              일치합니다.
            </span>
          </div>
        )}

        {/* Roster Table */}
        <div
          tabIndex={0}
          role="region"
          aria-label="호차별 배차 편집표"
          className="table-scroll-region mt-4 rounded-md border border-slate-300"
        >
          <table className="w-full min-w-[620px] border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-300 bg-slate-100 text-slate-800">
                <th scope="col" className="w-18 border-r border-slate-300 px-2 py-2.5 text-center font-bold">
                  호차
                </th>
                <th scope="col" className="min-w-[170px] border-r border-slate-300 px-2.5 py-2.5 text-center font-bold">
                  배정 학급
                </th>
                <th scope="col" className="w-22 border-r border-slate-300 px-2 py-2.5 text-right font-bold">
                  학생 수
                </th>
                <th scope="col" className="w-22 border-r border-slate-300 px-2 py-2.5 text-right font-bold">
                  인솔교사
                </th>
                <th scope="col" className="w-20 border-r border-slate-300 px-2 py-2.5 text-right font-bold">
                  총 탑승
                </th>
                <th scope="col" className="min-w-[150px] px-2.5 py-2.5 text-center font-bold">
                  담당 인솔 역할
                </th>
              </tr>
            </thead>
            <tbody>
              {assignments.map((bus) => {
                const totalInBus = bus.studentCount + bus.teacherCount;
                const overCapacity = totalInBus > 45;
                return (
                  <tr
                    key={bus.busNumber}
                    className={`border-b border-slate-200 ${
                      overCapacity ? "bg-red-50/50" : "bg-white"
                    }`}
                  >
                    <th
                      scope="row"
                      className="border-r border-slate-200 bg-slate-50/60 px-2 py-2 text-center font-bold text-[#1E3A8A]"
                    >
                      {bus.busNumber}호차
                    </th>
                    <td className="border-r border-slate-200 p-1.5">
                      <input
                        type="text"
                        aria-label={`${bus.busNumber}호차 배정 학급`}
                        value={bus.classLabels}
                        onChange={(e) =>
                          updateBus(bus.busNumber, { classLabels: e.target.value })
                        }
                        className="inline-edit-field w-full rounded px-2 py-1 text-slate-900"
                      />
                    </td>
                    <td className="border-r border-slate-200 p-1.5">
                      <input
                        type="number"
                        min={0}
                        max={60}
                        aria-label={`${bus.busNumber}호차 학생 수`}
                        value={bus.studentCount}
                        onChange={(e) =>
                          updateBus(bus.busNumber, {
                            studentCount: Math.max(0, parseInt(e.target.value, 10) || 0),
                          })
                        }
                        className="inline-edit-field w-full rounded px-1.5 py-1 text-right tabular-nums text-slate-900"
                      />
                    </td>
                    <td className="border-r border-slate-200 p-1.5">
                      <input
                        type="number"
                        min={0}
                        max={20}
                        aria-label={`${bus.busNumber}호차 인솔교사 수`}
                        value={bus.teacherCount}
                        onChange={(e) =>
                          updateBus(bus.busNumber, {
                            teacherCount: Math.max(0, parseInt(e.target.value, 10) || 0),
                          })
                        }
                        className="inline-edit-field w-full rounded px-1.5 py-1 text-right tabular-nums text-slate-900"
                      />
                    </td>
                    <td
                      className={`border-r border-slate-200 px-2.5 py-2 text-right font-bold tabular-nums ${
                        overCapacity ? "text-red-700" : "text-slate-900"
                      }`}
                    >
                      {totalInBus}명
                    </td>
                    <td className="p-1.5">
                      <input
                        type="text"
                        aria-label={`${bus.busNumber}호차 인솔 역할`}
                        value={bus.leadTeacherRole}
                        onChange={(e) =>
                          updateBus(bus.busNumber, { leadTeacherRole: e.target.value })
                        }
                        className="inline-edit-field w-full rounded px-2 py-1 text-slate-700"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-[11px] text-slate-500">
          개인정보 보호를 위해 운전자 성명·연락처와 학생 실명은 저장하지 않으며,{" "}
          <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[10px]">.hwpx</code>{" "}
          인쇄 후 수기 기입란으로 제공됩니다.
        </p>
      </section>

      {/* Section 2: Mobile-Friendly Field Checkpoint Panel */}
      <section className="no-print rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Bus className="h-4.5 w-4.5 text-[#1E3A8A]" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-950">
                당일 현장 인원 점검 체크모드 (스마트폰 대응)
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              각 단계별 호차 탑승 인원 확인 후 버튼을 탭하면 이 기기에 자동 기록됩니다.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="dispatch-dark-mode-toggle"
              aria-pressed={isDark}
              onClick={onToggleDarkMode}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                isDark
                  ? "border-indigo-400/60 bg-indigo-950 text-indigo-100 hover:bg-indigo-900"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              {isDark ? (
                <Sun className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[#1E3A8A]" aria-hidden="true" />
              )}
              <span>{isDark ? "야간모드 켜짐" : "야간모드"}</span>
            </button>
            <span
              data-testid="dispatch-progress"
              className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold tabular-nums text-[#1E3A8A]"
            >
              진행률 {summary.progressPercent}% ({summary.completedChecks}/{summary.totalChecks})
            </span>
            <button
              type="button"
              onClick={handleResetChecks}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <RotateCcw className="h-3 w-3" />
              초기화
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-[#1E3A8A] transition-all duration-300"
            style={{ width: `${summary.progressPercent}%` }}
          />
        </div>

        {/* Bus Cards with 44px+ touch targets */}
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {assignments.map((bus) => (
            <div
              key={bus.busNumber}
              className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {bus.busNumber}호차 ·{" "}
                    <span className="font-semibold text-[#1E3A8A]">
                      {bus.classLabels}
                    </span>
                  </p>
                  <p className="text-[11px] tabular-nums text-slate-500">
                    학생 {bus.studentCount}명 + 교사 {bus.teacherCount}명 (총{" "}
                    {bus.studentCount + bus.teacherCount}명)
                  </p>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                {CHECKPOINT_META.map((cp) => {
                  const checked = bus.checkpoints[cp.key];
                  return (
                    <button
                      key={cp.key}
                      type="button"
                      aria-pressed={checked}
                      onClick={() => toggleCheckpoint(bus.busNumber, cp.key)}
                      className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                        checked
                          ? "border-emerald-500 bg-emerald-600 text-white shadow-2xs"
                          : "border-slate-300 bg-white text-slate-700 hover:border-[#1D4ED8] hover:bg-blue-50/40"
                      }`}
                    >
                      <CheckCircle2
                        className={`h-4 w-4 shrink-0 ${
                          checked ? "text-white" : "text-slate-300"
                        }`}
                        aria-hidden="true"
                      />
                      <span>{cp.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Student Lost-Child Safety Card Preview */}
      <section className="no-print rounded-xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <IdCard className="h-4.5 w-4.5 text-rose-700" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-bold text-slate-950">
                학생 미아방지·집결 안전카드 미리보기 (A4 8분할 절취용)
              </h3>
              <p className="text-xs text-slate-500">
                목걸이·배낭 케이스 크기로 A4 1장에 8장씩 출력되는 .hwpx 서식입니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDownloadSafetyCards}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
          >
            <Download className="h-3.5 w-3.5" />
            8분할 안전카드 .hwpx
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {assignments.slice(0, 2).map((bus) => (
            <div
              key={bus.busNumber}
              className="rounded-lg border-2 border-dashed border-slate-300 bg-slate-50/50 p-3.5 text-[11px] leading-relaxed text-slate-700"
            >
              <p className="font-bold text-[#1E3A8A]">
                [{plan.meta.schoolName || "○○학교"} 현장체험학습 안전카드]
              </p>
              <p className="mt-1">
                장소: <strong>{plan.meta.placeName}</strong> ({plan.meta.tripDate})
              </p>
              <p>
                소속: {plan.meta.grade} ____반 ____번 &nbsp; 이름: __________
              </p>
              <p>
                차량: <strong className="text-rose-700">{bus.busNumber}호차</strong> | 귀교 집합:{" "}
                {plan.meta.endTime} 전 안내 장소
              </p>
              <div className="my-2 border-t border-slate-200 pt-1.5 text-[10px] text-slate-600">
                <p className="font-bold text-slate-800">★ 길을 잃었을 때 3단계 약속</p>
                <p>1) 당황하지 말고 그 자리에 멈춰 서기</p>
                <p>2) 가까운 안내데스크·직원에게 도움 요청</p>
                <p>3) 비상연락(수기): 010-____-____ / 긴급 119</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
