import type { SourceSpan } from "./source";

export type DiagnosticSeverity = "error" | "warning" | "info";

/** The analysis stage that produced a diagnostic. */
export type DiagnosticStage = "lexer" | "parser" | "semantic";

export interface RelatedInformation {
  message: string;
  span: SourceSpan;
}

/**
 * The single diagnostic shape shared by every stage. Each stage narrows
 * `Code` to its own set of stable codes.
 */
export interface Diagnostic<Code extends string = string> {
  code: Code;
  stage: DiagnosticStage;
  severity: DiagnosticSeverity;
  message: string;
  span: SourceSpan;
  related?: RelatedInformation[];
}

/** Collects diagnostics for one stage, filling in `stage` automatically. */
export class DiagnosticBag<Code extends string> {
  private readonly items: Diagnostic<Code>[] = [];

  constructor(private readonly stage: DiagnosticStage) {}

  error(
    code: Code,
    message: string,
    span: SourceSpan,
    related?: RelatedInformation[],
  ) {
    this.add("error", code, message, span, related);
  }

  warning(
    code: Code,
    message: string,
    span: SourceSpan,
    related?: RelatedInformation[],
  ) {
    this.add("warning", code, message, span, related);
  }

  toArray(): Diagnostic<Code>[] {
    return [...this.items];
  }

  private add(
    severity: DiagnosticSeverity,
    code: Code,
    message: string,
    span: SourceSpan,
    related?: RelatedInformation[],
  ) {
    const diagnostic: Diagnostic<Code> = {
      code,
      stage: this.stage,
      severity,
      message,
      span,
    };
    if (related?.length) diagnostic.related = related;
    this.items.push(diagnostic);
  }
}
