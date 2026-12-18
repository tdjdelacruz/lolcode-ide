import type { SourceSpan } from "../common";
export interface ProgramNode {
  kind: "Program";
  version: "1.3";
  body: StatementNode[];
  span: SourceSpan;
}
export type StatementNode =
  | VariableDeclarationNode
  | AssignmentNode
  | OutputNode
  | InputNode
  | ConditionalNode
  | ExpressionStatementNode
  | ErrorStatementNode;
export interface VariableDeclarationNode {
  kind: "VariableDeclaration";
  name: string;
  nameSpan: SourceSpan;
  initializer?: ExpressionNode;
  span: SourceSpan;
}
export interface AssignmentNode {
  kind: "Assignment";
  name: string;
  nameSpan: SourceSpan;
  value: ExpressionNode;
  span: SourceSpan;
}
export interface OutputNode {
  kind: "Output";
  values: ExpressionNode[];
  span: SourceSpan;
}
export interface InputNode {
  kind: "Input";
  name: string;
  nameSpan: SourceSpan;
  span: SourceSpan;
}
/** `O RLY?` — branches on the current value of `IT`. */
export interface ConditionalNode {
  kind: "Conditional";
  /** Span of the `O RLY?` keyword itself. */
  keywordSpan: SourceSpan;
  thenBody: StatementNode[];
  elseBody: StatementNode[];
  span: SourceSpan;
}
/** A bare expression on its own line. Its value is stored in the implicit `IT`. */
export interface ExpressionStatementNode {
  kind: "ExpressionStatement";
  expression: ExpressionNode;
  span: SourceSpan;
}
/** Placeholder produced during error recovery. */
export interface ErrorStatementNode {
  kind: "ErrorStatement";
  span: SourceSpan;
}
export type ExpressionNode =
  | NumberLiteralNode
  | StringLiteralNode
  | BooleanLiteralNode
  | NoobLiteralNode
  | IdentifierNode
  | ItReferenceNode
  | UnaryExpressionNode
  | BinaryExpressionNode
  | ErrorExpressionNode;
export interface NumberLiteralNode {
  kind: "NumberLiteral";
  value: number;
  numericType: "NUMBR" | "NUMBAR";
  span: SourceSpan;
}
export interface StringLiteralNode {
  kind: "StringLiteral";
  value: string;
  span: SourceSpan;
}
export interface BooleanLiteralNode {
  kind: "BooleanLiteral";
  value: boolean;
  span: SourceSpan;
}
export interface NoobLiteralNode {
  kind: "NoobLiteral";
  span: SourceSpan;
}
export interface IdentifierNode {
  kind: "Identifier";
  name: string;
  span: SourceSpan;
}
export interface ItReferenceNode {
  kind: "ItReference";
  span: SourceSpan;
}
export interface UnaryExpressionNode {
  kind: "UnaryExpression";
  operator: "NOT";
  operand: ExpressionNode;
  span: SourceSpan;
}
export type ArithmeticOperator =
  | "SUM_OF"
  | "DIFF_OF"
  | "PRODUKT_OF"
  | "QUOSHUNT_OF"
  | "MOD_OF"
  | "BIGGR_OF"
  | "SMALLR_OF";
export type BooleanOperator = "BOTH_OF" | "EITHER_OF" | "WON_OF";
export type ComparisonOperator = "BOTH_SAEM" | "DIFFRINT";
export type BinaryOperator =
  ArithmeticOperator | BooleanOperator | ComparisonOperator;
export interface BinaryExpressionNode {
  kind: "BinaryExpression";
  operator: BinaryOperator;
  left: ExpressionNode;
  right: ExpressionNode;
  span: SourceSpan;
}
/** Placeholder produced during error recovery. */
export interface ErrorExpressionNode {
  kind: "ErrorExpression";
  span: SourceSpan;
}
