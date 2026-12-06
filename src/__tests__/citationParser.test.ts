import { describe, expect, it } from "vitest";
import {
  extractTextFromInteraction,
  parseCitationsFromInteraction,
  type InteractionLike,
} from "../services/geminiClient";

describe("citationParser", () => {
  it("extracts deduplicated place_citation and url_citation annotations from interaction steps", () => {
    const mockInteraction: InteractionLike = {
      id: "int_001",
      status: "completed",
      steps: [
        {
          type: "google_maps_result",
          result: [
            {
              places: [
                {
                  name: "Gwacheon National Science Museum",
                  url: "https://maps.google.com/?cid=1001",
                  place_id: "places/ChIJ1001",
                },
              ],
            },
          ],
        },
        {
          type: "model_output",
          content: [
            {
              type: "text",
              text: "Large bus parking is available at East Parking Lot and Hallym Hospital ER is 12 minutes away.",
              annotations: [
                {
                  type: "place_citation",
                  name: "Gwacheon National Science Museum",
                  url: "https://maps.google.com/?cid=1001",
                  place_id: "places/ChIJ1001",
                },
                {
                  type: "place_citation",
                  name: "Hallym University Sacred Heart Hospital",
                  url: "https://maps.google.com/?cid=2002",
                  place_id: "places/ChIJ2002",
                },
                {
                  type: "url_citation",
                  title: "sciencecenter.go.kr",
                  url: "https://www.sciencecenter.go.kr/guide",
                  start_index: 0,
                  end_index: 50,
                },
                {
                  // duplicate URL should be deduplicated
                  type: "url_citation",
                  title: "duplicate",
                  url: "https://www.sciencecenter.go.kr/guide",
                },
              ],
            },
          ],
        },
      ],
    };

    const parsed = parseCitationsFromInteraction(mockInteraction);
    expect(parsed.maps).toHaveLength(2);
    expect(parsed.maps[0]).toEqual({
      name: "Gwacheon National Science Museum",
      url: "https://maps.google.com/?cid=1001",
      placeId: "places/ChIJ1001",
    });
    expect(parsed.maps[1].name).toBe("Hallym University Sacred Heart Hospital");

    expect(parsed.search).toHaveLength(1);
    expect(parsed.search[0].title).toBe("sciencecenter.go.kr");
    expect(parsed.search[0].url).toBe("https://www.sciencecenter.go.kr/guide");
    expect(parsed.search[0].citedText).toBe(
      "Large bus parking is available at East Parking Lot"
    );

    expect(extractTextFromInteraction(mockInteraction)).toContain("East Parking Lot");
  });

  it("handles camelCase startIndex/endIndex and falls back to hostname when title is missing", () => {
    const mockInteraction: InteractionLike = {
      steps: [
        {
          type: "model_output",
          content: [
            {
              type: "text",
              text: "Closed every Monday.",
              annotations: [
                {
                  type: "url_citation",
                  url: "https://www.museum.go.kr/notice",
                  startIndex: 0,
                  endIndex: 20,
                },
              ],
            },
          ],
        },
      ],
    };

    const parsed = parseCitationsFromInteraction(mockInteraction);
    expect(parsed.search).toHaveLength(1);
    expect(parsed.search[0].title).toBe("museum.go.kr");
    expect(parsed.search[0].citedText).toBe("Closed every Monday.");
  });
});
