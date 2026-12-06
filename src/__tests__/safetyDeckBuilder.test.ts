import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { buildSafetyDeckBuffer } from "../services/pptx/safetyDeckBuilder";
import { createSampleFieldTripPlan } from "../services/samplePlan";

describe("safetyDeckBuilder (.pptx)", () => {
  it("generates a valid 8-slide OOXML .pptx ZIP archive for a day trip", async () => {
    const plan = createSampleFieldTripPlan();
    const bytes = await buildSafetyDeckBuffer(plan);

    expect(bytes.byteLength).toBeGreaterThan(10000);
    const zip = await JSZip.loadAsync(bytes);

    expect(zip.file("ppt/presentation.xml")).not.toBeNull();
    for (let i = 1; i <= 8; i += 1) {
      expect(zip.file(`ppt/slides/slide${i}.xml`), `missing slide${i}`).not.toBeNull();
    }
    expect(zip.file("ppt/slides/slide9.xml")).toBeNull();

    const slide1Xml = await zip.file("ppt/slides/slide1.xml")!.async("string");
    expect(slide1Xml).toContain("국립과천과학관");
    expect(slide1Xml).toContain("현장체험학습 출발 전 안전교육");
  });

  it("automatically inserts an overnight safety slide (9 slides total) for multi-day trips", async () => {
    const plan = createSampleFieldTripPlan();
    plan.meta.tripDuration = "1박 2일";
    plan.meta.tripDays = 2;
    plan.safety.overnightSafety = {
      accommodationName: "경주 보문 리조트",
      curfewTime: "22:00 취침 점호",
      nightPatrolPlan: "층별 2인 1조 순찰",
      fireEvacuationNote: "객실 비상구·완강기 위치 사전 확인",
    };

    const bytes = await buildSafetyDeckBuffer(plan);
    const zip = await JSZip.loadAsync(bytes);
    expect(zip.file("ppt/slides/slide9.xml")).not.toBeNull();

    const slide8Xml = await zip.file("ppt/slides/slide8.xml")!.async("string");
    expect(slide8Xml).toContain("경주 보문 리조트");
  });
});
