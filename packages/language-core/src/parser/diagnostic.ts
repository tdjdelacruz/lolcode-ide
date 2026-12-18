import type { Diagnostic } from "../common";

export type ParserDiagnosticCode =
  | "SYN001" // missing HAI
  | "SYN002" // missing/unsupported version
  | "SYN003" // missing KTHXBYE
  | "SYN004" // expected identifier
  | "SYN005" // expected expression
  | "SYN006" // expected AN
  | "SYN007" // expected conditional block marker
  | "SYN008" // unexpected token / missing separator
  | "SYN009" // unsupported (deferred) construct
  | "SYN010"; // VISIBLE without arguments

export type ParserDiagnostic = Diagnostic<ParserDiagnosticCode>;
