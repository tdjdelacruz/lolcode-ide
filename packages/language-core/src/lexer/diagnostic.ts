import type { Diagnostic } from "../common";

export type LexerDiagnosticCode =
  | "LEX001" // unterminated string
  | "LEX002" // invalid string escape
  | "LEX003" // unterminated block comment
  | "LEX004" // invalid character
  | "LEX005"; // malformed number

export type LexerDiagnostic = Diagnostic<LexerDiagnosticCode>;
