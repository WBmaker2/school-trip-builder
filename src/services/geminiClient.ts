import { GoogleGenAI } from "@google/genai";
import type { PlaceCitation, UrlCitation } from "../types/fieldTrip";

export const GEMINI_MODEL = "gemini-3.5-flash-lite" as const;

export type GeminiErrorCode =
  | "INVALID_KEY"
  | "RATE_LIMIT"
  | "NETWORK"
  | "BAD_REQUEST"
  | "SCHEMA_PARSE"
  | "UNKNOWN";

export class GeminiApiError extends Error {
  readonly code: GeminiErrorCode;
  readonly status?: number;

  constructor(code: GeminiErrorCode, message: string, status?: number) {
    super(message);
    this.name = "GeminiApiError";
    this.code = code;
    this.status = status;
  }
}

export interface InteractionLike {
  id?: string;
  status?: string;
  output_text?: string | null;
  steps?: Array<Record<string, unknown>>;
}

export interface ParsedCitations {
  maps: PlaceCitation[];
  search: UrlCitation[];
}

/**
 * Extracts final text output from an Interaction object (SDK or raw REST JSON).
 */
export function extractTextFromInteraction(interaction: InteractionLike): string {
  if (typeof interaction.output_text === "string" && interaction.output_text.trim()) {
    return interaction.output_text;
  }

  const steps = Array.isArray(interaction.steps) ? interaction.steps : [];
  const chunks: string[] = [];

  for (const step of steps) {
    if (step?.type !== "model_output") continue;
    const contentList = Array.isArray(step.content) ? step.content : [];
    for (const block of contentList) {
      if (
        block &&
        typeof block === "object" &&
        (block as Record<string, unknown>).type === "text" &&
        typeof (block as Record<string, unknown>).text === "string"
      ) {
        chunks.push((block as Record<string, unknown>).text as string);
      }
    }
  }

  return chunks.join("\n").trim();
}

/**
 * Extracts Google Maps (`place_citation`) and Google Search (`url_citation`) citations
 * from `interaction.steps`, deduplicated by URL.
 */
export function parseCitationsFromInteraction(
  interaction: InteractionLike
): ParsedCitations {
  const mapsByUrl = new Map<string, PlaceCitation>();
  const searchByUrl = new Map<string, UrlCitation>();

  const steps = Array.isArray(interaction.steps) ? interaction.steps : [];

  for (const step of steps) {
    if (!step || typeof step !== "object") continue;

    // 1) Primary source: annotations on model_output text blocks
    if (step.type === "model_output" && Array.isArray(step.content)) {
      for (const block of step.content) {
        if (!block || typeof block !== "object") continue;
        const b = block as Record<string, unknown>;
        if (b.type !== "text") continue;

        const blockText = typeof b.text === "string" ? b.text : "";
        const annotations = Array.isArray(b.annotations) ? b.annotations : [];

        for (const rawAnn of annotations) {
          if (!rawAnn || typeof rawAnn !== "object") continue;
          const ann = rawAnn as Record<string, unknown>;

          if (ann.type === "place_citation") {
            const url = typeof ann.url === "string" ? ann.url.trim() : "";
            const name =
              typeof ann.name === "string" && ann.name.trim()
                ? ann.name.trim()
                : "Google Maps 장소";
            const placeId =
              typeof ann.place_id === "string"
                ? ann.place_id
                : typeof ann.placeId === "string"
                  ? ann.placeId
                  : undefined;

            if (url && !mapsByUrl.has(url)) {
              mapsByUrl.set(url, { name, url, placeId });
            }
          } else if (ann.type === "url_citation") {
            const url = typeof ann.url === "string" ? ann.url.trim() : "";
            if (!url) continue;

            const title =
              typeof ann.title === "string" && ann.title.trim()
                ? ann.title.trim()
                : extractDomainLabel(url);

            const startIdx =
              typeof ann.start_index === "number"
                ? ann.start_index
                : typeof ann.startIndex === "number"
                  ? ann.startIndex
                  : undefined;
            const endIdx =
              typeof ann.end_index === "number"
                ? ann.end_index
                : typeof ann.endIndex === "number"
                  ? ann.endIndex
                  : undefined;

            let citedText: string | undefined;
            if (
              typeof startIdx === "number" &&
              typeof endIdx === "number" &&
              startIdx >= 0 &&
              endIdx > startIdx &&
              endIdx <= blockText.length
            ) {
              citedText = blockText.slice(startIdx, endIdx).trim();
            }

            if (!searchByUrl.has(url)) {
              searchByUrl.set(url, { title, url, citedText });
            }
          }
        }
      }
    }

    // 2) Secondary fallback: google_maps_result step places
    if (step.type === "google_maps_result" && Array.isArray(step.result)) {
      for (const item of step.result) {
        if (!item || typeof item !== "object") continue;
        const places = (item as Record<string, unknown>).places;
        if (!Array.isArray(places)) continue;
        for (const p of places) {
          if (!p || typeof p !== "object") continue;
          const place = p as Record<string, unknown>;
          const url = typeof place.url === "string" ? place.url.trim() : "";
          const name =
            typeof place.name === "string" && place.name.trim()
              ? place.name.trim()
              : "";
          const placeId =
            typeof place.place_id === "string" ? place.place_id : undefined;
          if (url && name && !mapsByUrl.has(url)) {
            mapsByUrl.set(url, { name, url, placeId });
          }
        }
      }
    }
  }

  return {
    maps: Array.from(mapsByUrl.values()),
    search: Array.from(searchByUrl.values()),
  };
}

function extractDomainLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Safely parses JSON returned by the model, stripping markdown fences if present.
 */
export function parseJsonSafely<T = unknown>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Try extracting the outermost JSON object
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
      } catch {
        // fall through
      }
    }
    throw new GeminiApiError(
      "SCHEMA_PARSE",
      "AI 응답을 JSON 구조로 해석하지 못했습니다. 다시 시도해 주세요."
    );
  }
}

export function classifyGeminiError(err: unknown): GeminiApiError {
  if (err instanceof GeminiApiError) return err;

  const message =
    err instanceof Error ? err.message : typeof err === "string" ? err : "알 수 없는 오류";
  const status =
    typeof (err as { status?: unknown })?.status === "number"
      ? (err as { status: number }).status
      : typeof (err as { statusCode?: unknown })?.statusCode === "number"
        ? (err as { statusCode: number }).statusCode
        : undefined;

  if (
    status === 401 ||
    status === 403 ||
    /API_KEY_INVALID|API key not valid|invalid api key|permission denied|unauthenticated/i.test(
      message
    )
  ) {
    return new GeminiApiError(
      "INVALID_KEY",
      "API 키가 올바르지 않거나 권한이 없습니다. Google AI Studio에서 발급한 무료 키를 다시 확인해 주세요.",
      status ?? 401
    );
  }

  if (
    status === 429 ||
    /429|RESOURCE_EXHAUSTED|quota|rate limit/i.test(message)
  ) {
    return new GeminiApiError(
      "RATE_LIMIT",
      "무료 API 분당 호출 한도(429)에 도달했습니다. 잠시 후 다시 시도하거나 선택 섹션만 재조회해 주세요.",
      429
    );
  }

  if (
    status === 400 ||
    /400|INVALID_ARGUMENT|bad request/i.test(message)
  ) {
    return new GeminiApiError(
      "BAD_REQUEST",
      `요청 형식 오류(400): ${message}`,
      400
    );
  }

  if (
    /Failed to fetch|NetworkError|Load failed|ERR_INTERNET_DISCONNECTED|offline/i.test(
      message
    ) ||
    (typeof navigator !== "undefined" && navigator.onLine === false)
  ) {
    return new GeminiApiError(
      "NETWORK",
      "네트워크 연결이 불안정하거나 오프라인 상태입니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요."
    );
  }

  return new GeminiApiError("UNKNOWN", `Gemini API 호출 중 오류가 발생했습니다: ${message}`, status);
}

export interface CreateInteractionOptions {
  input: string;
  system_instruction?: string;
  tools?: Array<
    | { type: "google_maps"; latitude?: number; longitude?: number }
    | { type: "google_search" }
  >;
  response_format?: {
    type: "text";
    mime_type: "application/json";
    schema: Record<string, unknown>;
  };
  thinking_level: "minimal" | "low" | "medium" | "high";
}

/**
 * Invokes Gemini 3.5 Flash-Lite via the official @google/genai Interactions API.
 * Strictly omits legacy sampling params (temperature, top_p, top_k).
 */
export async function callGeminiInteraction(
  apiKey: string,
  options: CreateInteractionOptions
): Promise<InteractionLike> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new GeminiApiError(
      "INVALID_KEY",
      "Gemini API 키가 설정되지 않았습니다. 상단 [API 키 설정]에서 무료 키를 입력해 주세요."
    );
  }

  try {
    const ai = new GoogleGenAI({ apiKey: trimmedKey });

    const payload: Record<string, unknown> = {
      model: GEMINI_MODEL,
      input: options.input,
      store: false,
      generation_config: {
        thinking_level: options.thinking_level,
      },
    };

    if (options.system_instruction) {
      payload.system_instruction = options.system_instruction;
    }
    if (options.tools && options.tools.length > 0) {
      payload.tools = options.tools;
    }
    if (options.response_format) {
      payload.response_format = options.response_format;
    }

    const interaction = await ai.interactions.create(
      payload as Parameters<typeof ai.interactions.create>[0]
    );
    return interaction as unknown as InteractionLike;
  } catch (err) {
    throw classifyGeminiError(err);
  }
}

/**
 * Lightweight connection check for the API Key modal.
 */
export async function testApiKeyConnection(
  apiKey: string
): Promise<{ ok: true; latencyMs: number; model: string }> {
  const start = performance.now();
  await callGeminiInteraction(apiKey, {
    input: "Reply with OK.",
    thinking_level: "minimal",
  });
  return {
    ok: true,
    latencyMs: Math.round(performance.now() - start),
    model: GEMINI_MODEL,
  };
}
