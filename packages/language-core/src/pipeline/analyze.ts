import { tokenize } from "../lexer";
import { parseTokens } from "../parser";
import { analyze } from "../semantic";
import { combineDiagnostics } from "./diagnostics";
import type { AnalysisDiagnostic, AnalysisResult } from "./results";

/**
 * Runs the full front end: lexer → parser → semantic analyzer.
 * Each stage runs even if an earlier one reported errors, so the IDE can show
 * as much feedback as possible. Never throws on user-authored input.
 */
export function analyzeSource(source: string): AnalysisResult {
  const lexed = tokenize(source);
  const parsed = parseTokens(lexed.tokens);
  const checked = analyze(parsed.ast);

  const diagnostics = combineDiagnostics<AnalysisDiagnostic>(
    lexed.diagnostics,
    parsed.diagnostics,
    checked.diagnostics,
  );
  const errorCount = diagnostics.filter((d) => d.severity === "error").length;

  return {
    source,
    tokens: lexed.tokens,
    ast: parsed.ast,
    diagnostics,
    semantic: { symbols: checked.symbols, it: checked.it },
    errorCount,
    warningCount: diagnostics.filter((d) => d.severity === "warning").length,
    hasErrors: errorCount > 0,
  };
}
