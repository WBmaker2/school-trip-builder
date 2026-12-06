import { describe, expect, it } from "vitest";
import {
  generateDefaultBusAssignments,
  summarizeBusAssignments,
} from "../services/busAssignment";

describe("busAssignment", () => {
  it("evenly distributes students and teachers with exact headcount conservation", () => {
    const roster = generateDefaultBusAssignments(123, 7, 4, "5학년");
    expect(roster).toHaveLength(4);

    const summary = summarizeBusAssignments(roster);
    expect(summary.totalAssignedStudents).toBe(123);
    expect(summary.totalAssignedTeachers).toBe(7);
    expect(summary.completedChecks).toBe(0);
    expect(summary.totalChecks).toBe(16);
    expect(summary.progressPercent).toBe(0);
  });

  it("computes accurate checkpoint progress percentage across all buses", () => {
    const roster = generateDefaultBusAssignments(80, 4, 2, "6학년");
    roster[0].checkpoints.departure = true;
    roster[0].checkpoints.arrival = true;
    roster[1].checkpoints.departure = true;
    roster[1].checkpoints.arrival = true;

    const summary = summarizeBusAssignments(roster);
    expect(summary.completedChecks).toBe(4);
    expect(summary.totalChecks).toBe(8);
    expect(summary.progressPercent).toBe(50);
    expect(summary.byStage.departure).toBe(2);
    expect(summary.byStage.arrival).toBe(2);
  });
});
