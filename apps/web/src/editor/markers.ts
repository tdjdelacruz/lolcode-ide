import type { Monaco } from "@monaco-editor/react";
import type { editor } from "monaco-editor";
import type { AnalysisDiagnostic } from "@lolcode/language-core";

const MARKER_OWNER = "lolcode-analyzer";

/** Shows diagnostics as squiggles in the editor. */
export function setDiagnosticMarkers(
  monaco: Monaco,
  model: editor.ITextModel,
  diagnostics: readonly AnalysisDiagnostic[],
) {
  const severity = {
    error: monaco.MarkerSeverity.Error,
    warning: monaco.MarkerSeverity.Warning,
    info: monaco.MarkerSeverity.Info,
  } as const;

  const markers = diagnostics.map((d): editor.IMarkerData => {
    const { start, end } = d.span;
    // Zero-width spans (e.g. "missing KTHXBYE" at EOF) still need a visible squiggle.
    const isEmpty = start.offset === end.offset;
    return {
      code: d.code,
      source: d.stage,
      message: d.message,
      severity: severity[d.severity],
      startLineNumber: start.line,
      startColumn: start.column,
      endLineNumber: end.line,
      endColumn: isEmpty ? end.column + 1 : end.column,
      relatedInformation: d.related?.map((r) => ({
        resource: model.uri,
        message: r.message,
        startLineNumber: r.span.start.line,
        startColumn: r.span.start.column,
        endLineNumber: r.span.end.line,
        endColumn: r.span.end.column,
      })),
    };
  });
  monaco.editor.setModelMarkers(model, MARKER_OWNER, markers);
}
