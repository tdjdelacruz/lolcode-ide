import type { Diagnostic, DiagnosticStage } from "../common";

const STAGE_ORDER: Record<DiagnosticStage, number> = {
  lexer: 0,
  parser: 1,
  semantic: 2,
};

/** Merges per-stage diagnostics into one list ordered by position, then stage. */
export function combineDiagnostics<D extends Diagnostic>(
  ...groups: readonly (readonly D[])[]
): D[] {
  return groups
    .flat()
    .sort(
      (a, b) =>
        a.span.start.offset - b.span.start.offset ||
        STAGE_ORDER[a.stage] - STAGE_ORDER[b.stage],
    );
}
