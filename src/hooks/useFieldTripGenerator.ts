import { useCallback, useState } from "react";
import {
  reRunPlanSection,
  runFullFieldTripPipeline,
} from "../services/fieldTripPipeline";
import { GeminiApiError } from "../services/geminiClient";
import { checkFormPii } from "../services/piiSanitizer";
import type {
  FieldTripFormInput,
  FieldTripPlan,
  PipelineStage,
  RequerySection,
  StageProgress,
  UnitPricePresets,
} from "../types/fieldTrip";

const INITIAL_PROGRESS: StageProgress = {
  stage1Status: "idle",
  stage2Status: "idle",
  stage3Status: "idle",
};

export interface UseFieldTripGeneratorResult {
  stage: PipelineStage;
  progress: StageProgress;
  errorMessage: string | null;
  errorCode: string | null;
  isBusy: boolean;
  clearError: () => void;
  generatePlan: (
    apiKey: string,
    form: FieldTripFormInput,
    presets: UnitPricePresets
  ) => Promise<FieldTripPlan | null>;
  requerySection: (
    apiKey: string,
    form: FieldTripFormInput,
    currentPlan: FieldTripPlan,
    section: RequerySection,
    presets: UnitPricePresets
  ) => Promise<FieldTripPlan | null>;
}

export function useFieldTripGenerator(): UseFieldTripGeneratorResult {
  const [stage, setStage] = useState<PipelineStage>("idle");
  const [progress, setProgress] = useState<StageProgress>(INITIAL_PROGRESS);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setErrorMessage(null);
    setErrorCode(null);
    setStage((prev) => (prev === "error" ? "idle" : prev));
  }, []);

  const handleProgressUpdate = useCallback((next: StageProgress) => {
    setProgress(next);
    if (next.stage3Status === "running") {
      setStage("stage3");
    } else if (next.usedSequentialFallback && next.stage1Status === "running") {
      setStage("stage1_retry");
    } else if (next.usedSequentialFallback && next.stage2Status === "running") {
      setStage("stage2_retry");
    } else if (next.stage1Status === "running" || next.stage2Status === "running") {
      setStage("stage1_2");
    }
  }, []);

  const generatePlan = useCallback(
    async (
      apiKey: string,
      form: FieldTripFormInput,
      presets: UnitPricePresets
    ): Promise<FieldTripPlan | null> => {
      const pii = checkFormPii(form);
      if (pii.hasViolation) {
        setErrorCode("PII_BLOCKED");
        setErrorMessage(
          `개인정보 보호를 위해 전송이 차단되었습니다: ${pii.violations[0].message}`
        );
        setStage("error");
        return null;
      }

      setErrorMessage(null);
      setErrorCode(null);
      setStage("stage1_2");
      setProgress({
        stage1Status: "running",
        stage2Status: "running",
        stage3Status: "idle",
      });

      try {
        const plan = await runFullFieldTripPipeline(
          apiKey,
          form,
          presets,
          handleProgressUpdate
        );
        setStage("done");
        return plan;
      } catch (err) {
        const geminiErr =
          err instanceof GeminiApiError
            ? err
            : new GeminiApiError(
                "UNKNOWN",
                err instanceof Error ? err.message : "계획서 생성 중 오류가 발생했습니다."
              );
        setErrorCode(geminiErr.code);
        setErrorMessage(geminiErr.message);
        setStage("error");
        return null;
      }
    },
    [handleProgressUpdate]
  );

  const requerySection = useCallback(
    async (
      apiKey: string,
      form: FieldTripFormInput,
      currentPlan: FieldTripPlan,
      section: RequerySection,
      presets: UnitPricePresets
    ): Promise<FieldTripPlan | null> => {
      const pii = checkFormPii(form);
      if (pii.hasViolation) {
        setErrorCode("PII_BLOCKED");
        setErrorMessage(
          `개인정보 보호를 위해 전송이 차단되었습니다: ${pii.violations[0].message}`
        );
        setStage("error");
        return null;
      }

      setErrorMessage(null);
      setErrorCode(null);
      setStage(section === "document" ? "stage3" : "stage1_2");

      try {
        const updated = await reRunPlanSection(
          apiKey,
          form,
          currentPlan,
          section,
          presets,
          handleProgressUpdate
        );
        setStage("done");
        return updated;
      } catch (err) {
        const geminiErr =
          err instanceof GeminiApiError
            ? err
            : new GeminiApiError(
                "UNKNOWN",
                err instanceof Error ? err.message : "섹션 재조회 중 오류가 발생했습니다."
              );
        setErrorCode(geminiErr.code);
        setErrorMessage(geminiErr.message);
        setStage("error");
        return null;
      }
    },
    [handleProgressUpdate]
  );

  const isBusy =
    stage === "stage1_2" ||
    stage === "stage1_retry" ||
    stage === "stage2_retry" ||
    stage === "stage3";

  return {
    stage,
    progress,
    errorMessage,
    errorCode,
    isBusy,
    clearError,
    generatePlan,
    requerySection,
  };
}
