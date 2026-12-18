import { useDeferredValue, useMemo } from "react";
import { analyzeSource } from "@lolcode/language-core";
import type { AnalysisResult } from "@lolcode/language-core";

export type AnalysisState =
  | { status: "ok"; result: AnalysisResult; stale: boolean }
  | { status: "crashed"; error: Error };

/**
 * Re-analyzes on every edit. `useDeferredValue` keeps typing responsive by
 * letting React skip intermediate versions while it is busy.
 */
export function useAnalysis(code: string): AnalysisState {
  const deferredCode = useDeferredValue(code);
  const state = useMemo<AnalysisState>(() => {
    try {
      return {
        status: "ok",
        result: analyzeSource(deferredCode),
        stale: false,
      };
    } catch (error) {
      // analyzeSource should never throw; surface it as an internal bug if it does.
      console.error("LOLCODE analysis crashed", error);
      return {
        status: "crashed",
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  }, [deferredCode]);

  return state.status === "ok"
    ? { ...state, stale: deferredCode !== code }
    : state;
}
