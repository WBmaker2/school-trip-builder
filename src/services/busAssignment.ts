import type { BusAssignment } from "../types/fieldTrip";

/**
 * Evenly distributes students and accompanying teachers across N buses.
 * Guarantees exact headcount conservation (sum === studentCount & teacherCount).
 */
export function generateDefaultBusAssignments(
  studentCount: number,
  teacherCount: number,
  busCount: number,
  gradeLabel = ""
): BusAssignment[] {
  const safeBusCount = Math.max(1, Math.floor(busCount));
  const safeStudents = Math.max(0, Math.floor(studentCount));
  const safeTeachers = Math.max(0, Math.floor(teacherCount));

  const baseStudents = Math.floor(safeStudents / safeBusCount);
  const studentRemainder = safeStudents % safeBusCount;

  const baseTeachers = Math.floor(safeTeachers / safeBusCount);
  const teacherRemainder = safeTeachers % safeBusCount;

  const assignments: BusAssignment[] = [];

  for (let i = 0; i < safeBusCount; i += 1) {
    const busNumber = i + 1;
    const assignedStudents = baseStudents + (i < studentRemainder ? 1 : 0);
    const assignedTeachers = baseTeachers + (i < teacherRemainder ? 1 : 0);

    const leadRole =
      busNumber === 1
        ? "총괄·선두 인솔교사"
        : busNumber === safeBusCount && safeBusCount > 1
          ? "후미 안전·보건 인솔교사"
          : `${busNumber}호차 담임 인솔교사`;

    const classLabels = gradeLabel
      ? `${gradeLabel} ${busNumber}반(또는 ${busNumber}호차 편성반)`
      : `${busNumber}호차 편성 학급`;

    assignments.push({
      busNumber,
      classLabels,
      studentCount: assignedStudents,
      teacherCount: assignedTeachers,
      leadTeacherRole: leadRole,
      checkpoints: {
        departure: false,
        arrival: false,
        lunch: false,
        returnTrip: false,
      },
    });
  }

  return assignments;
}

export interface CheckpointSummary {
  totalBuses: number;
  totalAssignedStudents: number;
  totalAssignedTeachers: number;
  completedChecks: number;
  totalChecks: number;
  progressPercent: number;
  byStage: {
    departure: number;
    arrival: number;
    lunch: number;
    returnTrip: number;
  };
}

export function summarizeBusAssignments(
  assignments: BusAssignment[]
): CheckpointSummary {
  const totalBuses = assignments.length;
  let totalAssignedStudents = 0;
  let totalAssignedTeachers = 0;
  const byStage = {
    departure: 0,
    arrival: 0,
    lunch: 0,
    returnTrip: 0,
  };

  for (const bus of assignments) {
    totalAssignedStudents += Math.max(0, Math.floor(bus.studentCount));
    totalAssignedTeachers += Math.max(0, Math.floor(bus.teacherCount));
    if (bus.checkpoints.departure) byStage.departure += 1;
    if (bus.checkpoints.arrival) byStage.arrival += 1;
    if (bus.checkpoints.lunch) byStage.lunch += 1;
    if (bus.checkpoints.returnTrip) byStage.returnTrip += 1;
  }

  const totalChecks = totalBuses * 4;
  const completedChecks =
    byStage.departure + byStage.arrival + byStage.lunch + byStage.returnTrip;
  const progressPercent =
    totalChecks > 0 ? Math.round((completedChecks / totalChecks) * 100) : 0;

  return {
    totalBuses,
    totalAssignedStudents,
    totalAssignedTeachers,
    completedChecks,
    totalChecks,
    progressPercent,
    byStage,
  };
}
