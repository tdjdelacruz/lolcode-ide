import type { Diagnostic } from "../common";

export type SemanticDiagnosticCode =
  | "SEM001" // duplicate declaration
  | "SEM002" // undeclared variable / input target
  | "SEM003" // use before initialization
  | "SEM004" // assignment to undeclared variable
  | "SEM005" // invalid arithmetic operands
  | "SEM006" // invalid boolean operands
  | "SEM007" // invalid comparison operands
  | "SEM008" // IT read before it has a value
  | "SEM009" // comparison involving NOOB
  | "SEM010" // O RLY? on a non-TROOF IT (warning)
  | "SEM011"; // division by literal zero

export type SemanticDiagnostic = Diagnostic<SemanticDiagnosticCode>;
