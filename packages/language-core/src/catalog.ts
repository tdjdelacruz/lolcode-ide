import type { DiagnosticSeverity, DiagnosticStage } from "./common";
import type { DiagnosticCode } from "./pipeline";

export interface DiagnosticCatalogEntry {
  code: DiagnosticCode;
  stage: DiagnosticStage;
  severity: DiagnosticSeverity;
  title: string;
}

/** Human-readable reference for every diagnostic code the analyzer can emit. */
export const DIAGNOSTIC_CATALOG: readonly DiagnosticCatalogEntry[] = [
  {
    code: "LEX001",
    stage: "lexer",
    severity: "error",
    title: "Unterminated string literal",
  },
  {
    code: "LEX002",
    stage: "lexer",
    severity: "error",
    title: "Unsupported string escape",
  },
  {
    code: "LEX003",
    stage: "lexer",
    severity: "error",
    title: "OBTW comment is missing TLDR",
  },
  {
    code: "LEX004",
    stage: "lexer",
    severity: "error",
    title: "Unexpected character",
  },
  {
    code: "LEX005",
    stage: "lexer",
    severity: "error",
    title: "Malformed number",
  },
  {
    code: "SYN001",
    stage: "parser",
    severity: "error",
    title: "Program must start with HAI",
  },
  {
    code: "SYN002",
    stage: "parser",
    severity: "error",
    title: "Missing or unsupported version",
  },
  {
    code: "SYN003",
    stage: "parser",
    severity: "error",
    title: "Program must end with KTHXBYE",
  },
  {
    code: "SYN004",
    stage: "parser",
    severity: "error",
    title: "Expected a variable name",
  },
  {
    code: "SYN005",
    stage: "parser",
    severity: "error",
    title: "Expected an expression",
  },
  {
    code: "SYN006",
    stage: "parser",
    severity: "error",
    title: "Expected AN between operands",
  },
  {
    code: "SYN007",
    stage: "parser",
    severity: "error",
    title: "Malformed O RLY? block",
  },
  {
    code: "SYN008",
    stage: "parser",
    severity: "error",
    title: "Unexpected token",
  },
  {
    code: "SYN009",
    stage: "parser",
    severity: "error",
    title: "Feature not supported yet",
  },
  {
    code: "SYN010",
    stage: "parser",
    severity: "error",
    title: "VISIBLE without arguments",
  },
  {
    code: "SEM001",
    stage: "semantic",
    severity: "error",
    title: "Duplicate declaration",
  },
  {
    code: "SEM002",
    stage: "semantic",
    severity: "error",
    title: "Undeclared variable",
  },
  {
    code: "SEM003",
    stage: "semantic",
    severity: "error",
    title: "Variable used before it has a value",
  },
  {
    code: "SEM004",
    stage: "semantic",
    severity: "error",
    title: "Assignment to undeclared variable",
  },
  {
    code: "SEM005",
    stage: "semantic",
    severity: "error",
    title: "Arithmetic needs numeric operands",
  },
  {
    code: "SEM006",
    stage: "semantic",
    severity: "error",
    title: "Boolean operator needs TROOF operands",
  },
  {
    code: "SEM007",
    stage: "semantic",
    severity: "error",
    title: "Comparison of incompatible types",
  },
  {
    code: "SEM008",
    stage: "semantic",
    severity: "error",
    title: "IT read before it has a value",
  },
  {
    code: "SEM009",
    stage: "semantic",
    severity: "error",
    title: "Comparison involving NOOB",
  },
  {
    code: "SEM010",
    stage: "semantic",
    severity: "warning",
    title: "O RLY? on a non-TROOF value",
  },
  {
    code: "SEM011",
    stage: "semantic",
    severity: "error",
    title: "Division by zero",
  },
];
