import { DiagnosticBag } from "../common";
import type { SourceSpan } from "../common";
import type {
  BinaryExpressionNode,
  ConditionalNode,
  ExpressionNode,
  ProgramNode,
  StatementNode,
} from "../parser";
import type { SemanticDiagnosticCode } from "./diagnostic";
import type { SemanticResult } from "./result";
import type { ItState, SemanticType, SymbolTable } from "./types";

/** Everything the analyzer tracks while walking statements in order. */
interface AnalysisState {
  symbols: SymbolTable;
  it: ItState;
}

const isNumeric = (type: SemanticType) => type === "NUMBR" || type === "NUMBAR";

/** Joins the types a variable may have after two alternative branches. */
function mergeTypes(a: SemanticType, b: SemanticType): SemanticType {
  if (a === b) return a;
  if (isNumeric(a) && isNumeric(b)) return "NUMBAR";
  return "UNKNOWN";
}

function cloneState(state: AnalysisState): AnalysisState {
  return {
    symbols: new Map(
      [...state.symbols].map(([name, symbol]) => [name, { ...symbol }]),
    ),
    it: { ...state.it },
  };
}

/**
 * Static checker: tracks declarations, initialization and inferred types in
 * program order. It never evaluates the program.
 *
 * To avoid cascades, any operation with an `UNKNOWN` operand yields
 * `UNKNOWN` silently: the original error has already been reported.
 */
export class SemanticAnalyzer {
  private diagnostics = new DiagnosticBag<SemanticDiagnosticCode>("semantic");
  private state: AnalysisState = SemanticAnalyzer.initialState();

  private static initialState(): AnalysisState {
    return { symbols: new Map(), it: { type: "NOOB", initialized: false } };
  }

  analyze(program: ProgramNode): SemanticResult {
    this.diagnostics = new DiagnosticBag("semantic");
    this.state = SemanticAnalyzer.initialState();

    this.analyzeStatements(program.body);

    const { symbols, it } = cloneState(this.state);
    return { diagnostics: this.diagnostics.toArray(), symbols, it };
  }

  // ------------------------------------------------------------- statements

  private analyzeStatements(statements: readonly StatementNode[]): void {
    for (const statement of statements) this.analyzeStatement(statement);
  }

  private analyzeStatement(statement: StatementNode): void {
    switch (statement.kind) {
      case "VariableDeclaration": {
        const type = statement.initializer
          ? this.inferExpression(statement.initializer)
          : "NOOB";
        const existing = this.state.symbols.get(statement.name);
        if (existing) {
          this.error(
            "SEM001",
            `Variable '${statement.name}' is already declared.`,
            statement.nameSpan,
            [
              {
                message: `'${statement.name}' was first declared here.`,
                span: existing.declarationSpan,
              },
            ],
          );
          return;
        }
        this.state.symbols.set(statement.name, {
          name: statement.name,
          type,
          initialized: statement.initializer !== undefined,
          declarationSpan: statement.nameSpan,
        });
        return;
      }

      case "Assignment": {
        const valueType = this.inferExpression(statement.value);
        const symbol = this.state.symbols.get(statement.name);
        if (!symbol) {
          this.error(
            "SEM004",
            `Cannot assign to undeclared variable '${statement.name}'. Declare it first with I HAS A.`,
            statement.nameSpan,
          );
          return;
        }
        symbol.type = valueType;
        symbol.initialized = true;
        return;
      }

      case "Output":
        // VISIBLE accepts any type and does not change IT.
        for (const value of statement.values) this.inferExpression(value);
        return;

      case "Input": {
        const symbol = this.state.symbols.get(statement.name);
        if (!symbol) {
          this.error(
            "SEM002",
            `Input target '${statement.name}' has not been declared.`,
            statement.nameSpan,
          );
          return;
        }
        // Input is always read as text.
        symbol.type = "YARN";
        symbol.initialized = true;
        return;
      }

      case "ExpressionStatement":
        this.state.it = {
          type: this.inferExpression(statement.expression),
          initialized: true,
        };
        return;

      case "Conditional":
        this.analyzeConditional(statement);
        return;

      case "ErrorStatement":
        return;
    }
  }

  private analyzeConditional(node: ConditionalNode): void {
    const { it } = this.state;
    const headerSpan = node.keywordSpan;
    if (!it.initialized) {
      this.error(
        "SEM008",
        "O RLY? checks IT, but IT has no value yet. Put an expression on the line before O RLY?.",
        headerSpan,
      );
    } else if (it.type !== "TROOF" && it.type !== "UNKNOWN") {
      this.warning(
        "SEM010",
        `O RLY? expects IT to be a TROOF; IT is ${it.type} and will be cast.`,
        headerSpan,
      );
    }

    // Each branch starts from the same state. Afterwards only variables that
    // existed before the conditional survive, with their types merged.
    const before = cloneState(this.state);

    this.analyzeStatements(node.thenBody);
    const afterThen = this.state;

    this.state = cloneState(before);
    this.analyzeStatements(node.elseBody);
    const afterElse = this.state;

    this.state = before;
    for (const [name, symbol] of before.symbols) {
      const a = afterThen.symbols.get(name);
      const b = afterElse.symbols.get(name);
      if (!a || !b) continue;
      symbol.type = mergeTypes(a.type, b.type);
      symbol.initialized = a.initialized && b.initialized;
    }
    before.it = {
      type: mergeTypes(afterThen.it.type, afterElse.it.type),
      initialized: afterThen.it.initialized && afterElse.it.initialized,
    };
  }

  // ------------------------------------------------------------ expressions

  private inferExpression(expression: ExpressionNode): SemanticType {
    switch (expression.kind) {
      case "NumberLiteral":
        return expression.numericType;
      case "StringLiteral":
        return "YARN";
      case "BooleanLiteral":
        return "TROOF";
      case "NoobLiteral":
        return "NOOB";
      case "ErrorExpression":
        return "UNKNOWN";

      case "Identifier": {
        const symbol = this.state.symbols.get(expression.name);
        if (!symbol) {
          this.error(
            "SEM002",
            `Variable '${expression.name}' has not been declared.`,
            expression.span,
          );
          return "UNKNOWN";
        }
        if (!symbol.initialized) {
          this.error(
            "SEM003",
            `Variable '${expression.name}' is used before it is given a value.`,
            expression.span,
            [
              {
                message: `'${expression.name}' is declared here without ITZ.`,
                span: symbol.declarationSpan,
              },
            ],
          );
          return "UNKNOWN";
        }
        return symbol.type;
      }

      case "ItReference":
        if (!this.state.it.initialized) {
          this.error(
            "SEM008",
            "IT is read before it has received a value.",
            expression.span,
          );
          return "UNKNOWN";
        }
        return this.state.it.type;

      case "UnaryExpression": {
        const operand = this.inferExpression(expression.operand);
        if (operand === "UNKNOWN") return "UNKNOWN";
        if (operand !== "TROOF") {
          this.error(
            "SEM006",
            `NOT expects a TROOF operand; received ${operand}.`,
            expression.span,
          );
          return "UNKNOWN";
        }
        return "TROOF";
      }

      case "BinaryExpression":
        return this.inferBinaryExpression(expression);
    }
  }

  private inferBinaryExpression(
    expression: BinaryExpressionNode,
  ): SemanticType {
    const left = this.inferExpression(expression.left);
    const right = this.inferExpression(expression.right);
    if (left === "UNKNOWN" || right === "UNKNOWN") return "UNKNOWN";

    const op = expression.operator.replace("_", " ");
    switch (expression.operator) {
      case "SUM_OF":
      case "DIFF_OF":
      case "PRODUKT_OF":
      case "QUOSHUNT_OF":
      case "MOD_OF":
      case "BIGGR_OF":
      case "SMALLR_OF": {
        if (!isNumeric(left) || !isNumeric(right)) {
          this.error(
            "SEM005",
            `${op} expects NUMBR or NUMBAR operands; received ${left} and ${right}.`,
            expression.span,
          );
          return "UNKNOWN";
        }
        const isDivision =
          expression.operator === "QUOSHUNT_OF" ||
          expression.operator === "MOD_OF";
        if (
          isDivision &&
          expression.right.kind === "NumberLiteral" &&
          expression.right.value === 0
        ) {
          this.error("SEM011", `${op} divides by zero.`, expression.right.span);
        }
        // QUOSHUNT OF is typed NUMBAR because the result may be fractional.
        return expression.operator === "QUOSHUNT_OF" ||
          left === "NUMBAR" ||
          right === "NUMBAR"
          ? "NUMBAR"
          : "NUMBR";
      }

      case "BOTH_OF":
      case "EITHER_OF":
      case "WON_OF":
        if (left !== "TROOF" || right !== "TROOF") {
          this.error(
            "SEM006",
            `${op} expects TROOF operands; received ${left} and ${right}.`,
            expression.span,
          );
          return "UNKNOWN";
        }
        return "TROOF";

      case "BOTH_SAEM":
      case "DIFFRINT":
        if (left === "NOOB" || right === "NOOB") {
          this.error(
            "SEM009",
            `${op} cannot compare NOOB values.`,
            expression.span,
          );
          return "UNKNOWN";
        }
        if (left !== right && !(isNumeric(left) && isNumeric(right))) {
          this.error(
            "SEM007",
            `${op} needs operands of compatible types; received ${left} and ${right}.`,
            expression.span,
          );
          return "UNKNOWN";
        }
        return "TROOF";
    }
  }

  // ---------------------------------------------------------------- helpers

  private error(
    code: SemanticDiagnosticCode,
    message: string,
    span: SourceSpan,
    related?: { message: string; span: SourceSpan }[],
  ) {
    this.diagnostics.error(code, message, span, related);
  }

  private warning(
    code: SemanticDiagnosticCode,
    message: string,
    span: SourceSpan,
  ) {
    this.diagnostics.warning(code, message, span);
  }
}

export function analyze(program: ProgramNode): SemanticResult {
  return new SemanticAnalyzer().analyze(program);
}
