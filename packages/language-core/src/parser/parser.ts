import { DiagnosticBag, START_POSITION, joinSpans, pointSpan } from "../common";
import type { SourceSpan } from "../common";
import { TokenType } from "../lexer";
import type { Token } from "../lexer";
import type {
  BinaryOperator,
  ConditionalNode,
  ExpressionNode,
  ProgramNode,
  StatementNode,
} from "./ast";
import type { ParserDiagnosticCode } from "./diagnostic";
import type { ParseResult } from "./result";

const BINARY_OPERATORS: ReadonlyMap<TokenType, BinaryOperator> = new Map([
  [TokenType.SUM_OF, "SUM_OF"],
  [TokenType.DIFF_OF, "DIFF_OF"],
  [TokenType.PRODUKT_OF, "PRODUKT_OF"],
  [TokenType.QUOSHUNT_OF, "QUOSHUNT_OF"],
  [TokenType.MOD_OF, "MOD_OF"],
  [TokenType.BIGGR_OF, "BIGGR_OF"],
  [TokenType.SMALLR_OF, "SMALLR_OF"],
  [TokenType.BOTH_OF, "BOTH_OF"],
  [TokenType.EITHER_OF, "EITHER_OF"],
  [TokenType.WON_OF, "WON_OF"],
  [TokenType.BOTH_SAEM, "BOTH_SAEM"],
  [TokenType.DIFFRINT, "DIFFRINT"],
]);

/** Tokens that can begin an expression. */
const EXPRESSION_START: ReadonlySet<TokenType> = new Set([
  TokenType.NUMBR_LITERAL,
  TokenType.NUMBAR_LITERAL,
  TokenType.YARN_LITERAL,
  TokenType.WIN,
  TokenType.FAIL,
  TokenType.NOOB,
  TokenType.IDENTIFIER,
  TokenType.IT,
  TokenType.NOT,
  ...BINARY_OPERATORS.keys(),
]);

const SEPARATORS: ReadonlySet<TokenType> = new Set([
  TokenType.NEWLINE,
  TokenType.COMMA,
]);

/** Tokens that end the current block; never consumed by recovery inside a statement. */
const BLOCK_BOUNDARIES: ReadonlySet<TokenType> = new Set([
  TokenType.YA_RLY,
  TokenType.NO_WAI,
  TokenType.OIC,
  TokenType.KTHXBYE,
  TokenType.EOF,
]);

/**
 * LOLCODE 1.3 keywords the MVP lexer does not know. They arrive as
 * identifiers, so they are recognized by their spelling at statement start.
 */
const UNSUPPORTED_STATEMENT_WORDS: ReadonlySet<string> = new Set([
  "MEBBE", // O RLY? ... MEBBE
  "WTF", // switch
  "OMG",
  "OMGWTF",
  "IM", // IM IN YR / IM OUTTA YR loops
  "GTFO",
  "HOW", // HOW IZ I functions
  "IF", // IF U SAY SO
  "FOUND", // FOUND YR
  "CAN", // CAN HAS imports
]);

/** Deferred expression forms, also arriving as identifiers. */
const UNSUPPORTED_EXPRESSION_WORDS: ReadonlySet<string> = new Set([
  "SMOOSH",
  "MAEK",
  "SRS",
]);
/** Deferred operators whose second word is `OF` (`ALL OF`, `ANY OF`). */
const UNSUPPORTED_OF_WORDS: ReadonlySet<string> = new Set(["ALL", "ANY"]);

/**
 * Recursive-descent parser for the supported LOLCODE subset.
 *
 * The parser never throws on malformed input: it reports a diagnostic,
 * resynchronizes on a statement separator or block boundary, and keeps
 * going, so the IDE always receives a (possibly partial) AST.
 */
export class Parser {
  private index = 0;
  private readonly tokens: readonly Token[];
  private readonly diagnostics = new DiagnosticBag<ParserDiagnosticCode>(
    "parser",
  );

  constructor(tokens: readonly Token[]) {
    const last = tokens.at(-1);
    this.tokens =
      last?.type === TokenType.EOF
        ? tokens
        : [
            ...tokens,
            {
              type: TokenType.EOF,
              lexeme: "",
              span: pointSpan(last?.span.end ?? START_POSITION),
            },
          ];
  }

  parse(): ParseResult {
    const start = this.parseHeader();
    const body = this.parseStatementList(
      [TokenType.KTHXBYE, TokenType.EOF],
      "program body",
    );
    const end = this.parseFooter();
    const ast: ProgramNode = {
      kind: "Program",
      version: "1.3",
      body,
      span: joinSpans(start, end),
    };
    return { ast, diagnostics: this.diagnostics.toArray() };
  }

  // ---------------------------------------------------------------- program

  private parseHeader(): SourceSpan {
    this.skipSeparators(); // blank lines / comments before HAI are fine
    let start = this.current().span;
    if (this.match(TokenType.HAI)) {
      start = this.previous().span;
    } else {
      this.error("SYN001", "Program must begin with HAI.", start);
      this.skipUntil([TokenType.HAI]);
      if (this.match(TokenType.HAI)) start = this.previous().span;
    }

    if (this.match(TokenType.VERSION)) {
      // The lexer only emits VERSION for "1.3"; kept defensive for other lexers.
      if (this.previous().value !== "1.3")
        this.error(
          "SYN002",
          "Only version 1.3 is supported.",
          this.previous().span,
        );
    } else {
      const found = this.current();
      this.error(
        "SYN002",
        found.type === TokenType.NUMBAR_LITERAL ||
          found.type === TokenType.NUMBR_LITERAL
          ? `Version ${found.lexeme} is not supported; use HAI 1.3.`
          : "Expected version 1.3 after HAI.",
        found.span,
      );
      if (!this.isAtSeparator() && !this.isAtEnd()) this.advance();
    }

    if (!this.skipSeparators())
      this.error(
        "SYN008",
        "Expected a new line after the program header.",
        this.current().span,
      );
    return start;
  }

  private parseFooter(): SourceSpan {
    if (!this.match(TokenType.KTHXBYE)) {
      this.error("SYN003", "Program is missing KTHXBYE.", this.current().span);
      return this.previous().span;
    }
    const end = this.previous().span;
    this.skipSeparators();
    if (!this.isAtEnd()) {
      this.error(
        "SYN008",
        "Unexpected content after KTHXBYE.",
        this.current().span,
      );
      this.skipUntil([]);
    }
    return end;
  }

  /**
   * Parses `{ statement separators }` until one of `stops` is reached.
   * Shared by the program body and conditional branches.
   */
  private parseStatementList(
    stops: readonly TokenType[],
    context: string,
  ): StatementNode[] {
    const statements: StatementNode[] = [];
    const isStop = () => stops.includes(this.current().type) || this.isAtEnd();

    while (!isStop()) {
      if (this.skipSeparators()) continue;

      const before = this.index;
      statements.push(this.parseStatement());
      if (this.index === before) {
        // Guarantee progress even if a statement rule consumed nothing.
        this.error(
          "SYN008",
          `Unexpected token '${this.current().lexeme}'.`,
          this.current().span,
        );
        this.advance();
      }

      if (!this.skipSeparators() && !isStop()) {
        this.error(
          "SYN008",
          `Expected a new line or ',' between statements in the ${context}.`,
          this.current().span,
        );
        this.synchronize(stops);
      }
    }
    return statements;
  }

  // ------------------------------------------------------------- statements

  private parseStatement(): StatementNode {
    const token = this.current();
    switch (token.type) {
      case TokenType.I_HAS_A:
        return this.parseDeclaration();
      case TokenType.VISIBLE:
        return this.parseOutput();
      case TokenType.GIMMEH:
        return this.parseInput();
      case TokenType.O_RLY:
        return this.parseConditional();
      case TokenType.IT:
        if (this.peekType(1) === TokenType.R) {
          this.error(
            "SYN004",
            "IT cannot be assigned with R; write the expression on its own line instead.",
            token.span,
          );
          return this.recoverStatement(token.span);
        }
        break;
      case TokenType.IDENTIFIER:
        if (this.peekType(1) === TokenType.R) return this.parseAssignment();
        if (this.isUnsupportedStatement(token)) {
          this.error(
            "SYN009",
            `'${token.lexeme}' is not supported yet.`,
            token.span,
          );
          return this.recoverStatement(token.span);
        }
        break;
    }

    if (EXPRESSION_START.has(token.type)) {
      const expression = this.parseExpression();
      return { kind: "ExpressionStatement", expression, span: expression.span };
    }

    this.error(
      "SYN008",
      `Unexpected token '${token.lexeme}' at the start of a statement.`,
      token.span,
    );
    return this.recoverStatement(token.span);
  }

  private isUnsupportedStatement(token: Token): boolean {
    if (UNSUPPORTED_STATEMENT_WORDS.has(token.lexeme)) return true;
    // `x IS NOW A <type>`
    const next = this.tokens[this.index + 1];
    return next?.type === TokenType.IDENTIFIER && next.lexeme === "IS";
  }

  private parseDeclaration(): StatementNode {
    const keyword = this.advance();
    const target = this.current();
    if (target.type === TokenType.IT) {
      this.error(
        "SYN004",
        "IT is the implicit variable and cannot be declared.",
        target.span,
      );
      return this.recoverStatement(keyword.span);
    }
    if (target.type !== TokenType.IDENTIFIER) {
      this.error(
        "SYN004",
        "Expected a variable name after I HAS A.",
        target.span,
      );
      return this.recoverStatement(keyword.span);
    }
    this.advance();

    if (!this.match(TokenType.ITZ)) {
      return {
        kind: "VariableDeclaration",
        name: target.lexeme,
        nameSpan: target.span,
        span: joinSpans(keyword.span, target.span),
      };
    }
    const initializer = this.parseExpression();
    return {
      kind: "VariableDeclaration",
      name: target.lexeme,
      nameSpan: target.span,
      initializer,
      span: joinSpans(keyword.span, initializer.span),
    };
  }

  private parseAssignment(): StatementNode {
    const target = this.advance();
    this.advance(); // R
    const value = this.parseExpression();
    return {
      kind: "Assignment",
      name: target.lexeme,
      nameSpan: target.span,
      value,
      span: joinSpans(target.span, value.span),
    };
  }

  private parseInput(): StatementNode {
    const keyword = this.advance();
    const target = this.current();
    if (target.type !== TokenType.IDENTIFIER) {
      this.error(
        "SYN004",
        "Expected a variable name after GIMMEH.",
        target.span,
      );
      return this.recoverStatement(keyword.span);
    }
    this.advance();
    return {
      kind: "Input",
      name: target.lexeme,
      nameSpan: target.span,
      span: joinSpans(keyword.span, target.span),
    };
  }

  private parseOutput(): StatementNode {
    const keyword = this.advance();
    const values: ExpressionNode[] = [];

    while (
      !this.isAtSeparator() &&
      !BLOCK_BOUNDARIES.has(this.current().type)
    ) {
      if (!EXPRESSION_START.has(this.current().type)) {
        this.error(
          "SYN008",
          `Unexpected token '${this.current().lexeme}' in VISIBLE.`,
          this.current().span,
        );
        this.advance();
        continue;
      }
      const before = this.index;
      values.push(this.parseExpression());
      if (this.index === before) break;
    }

    const last = values.at(-1);
    if (!last) {
      this.error(
        "SYN010",
        "VISIBLE needs at least one expression to print.",
        keyword.span,
      );
      return { kind: "ErrorStatement", span: keyword.span };
    }
    return { kind: "Output", values, span: joinSpans(keyword.span, last.span) };
  }

  private parseConditional(): ConditionalNode {
    const keyword = this.advance();
    this.skipSeparators();

    if (this.match(TokenType.YA_RLY)) {
      this.skipSeparators();
    } else {
      this.error(
        "SYN007",
        "Expected YA RLY after O RLY?.",
        this.current().span,
      );
      this.skipUntil([TokenType.YA_RLY, ...BLOCK_BOUNDARIES]);
      if (this.match(TokenType.YA_RLY)) this.skipSeparators();
    }

    const thenBody = this.parseStatementList(
      [TokenType.NO_WAI, TokenType.OIC, TokenType.KTHXBYE],
      "YA RLY branch",
    );

    let elseBody: StatementNode[] = [];
    if (this.match(TokenType.NO_WAI)) {
      this.skipSeparators();
      elseBody = this.parseStatementList(
        [TokenType.OIC, TokenType.KTHXBYE],
        "NO WAI branch",
      );
    }

    let end = this.previous().span;
    if (this.match(TokenType.OIC)) end = this.previous().span;
    else
      this.error(
        "SYN007",
        "Expected OIC to close O RLY?.",
        this.current().span,
      );

    return {
      kind: "Conditional",
      keywordSpan: keyword.span,
      thenBody,
      elseBody,
      span: joinSpans(keyword.span, end),
    };
  }

  /** Skips the rest of a broken statement and returns a placeholder node. */
  private recoverStatement(span: SourceSpan): StatementNode {
    this.synchronize([...BLOCK_BOUNDARIES]);
    return { kind: "ErrorStatement", span };
  }

  // ------------------------------------------------------------ expressions

  private parseExpression(): ExpressionNode {
    const token = this.current();

    switch (token.type) {
      case TokenType.NUMBR_LITERAL:
      case TokenType.NUMBAR_LITERAL:
        this.advance();
        return {
          kind: "NumberLiteral",
          value:
            typeof token.value === "number"
              ? token.value
              : Number(token.lexeme),
          numericType:
            token.type === TokenType.NUMBR_LITERAL ? "NUMBR" : "NUMBAR",
          span: token.span,
        };
      case TokenType.YARN_LITERAL:
        this.advance();
        return {
          kind: "StringLiteral",
          value: String(token.value ?? ""),
          span: token.span,
        };
      case TokenType.WIN:
      case TokenType.FAIL:
        this.advance();
        return {
          kind: "BooleanLiteral",
          value: token.type === TokenType.WIN,
          span: token.span,
        };
      case TokenType.NOOB:
        this.advance();
        return { kind: "NoobLiteral", span: token.span };
      case TokenType.IT:
        this.advance();
        return { kind: "ItReference", span: token.span };
      case TokenType.IDENTIFIER:
        return this.parseIdentifierExpression(token);
      case TokenType.NOT: {
        this.advance();
        const operand = this.parseOperand();
        return {
          kind: "UnaryExpression",
          operator: "NOT",
          operand,
          span: joinSpans(token.span, operand.span),
        };
      }
    }

    const operator = BINARY_OPERATORS.get(token.type);
    if (operator) {
      this.advance();
      const left = this.parseOperand();
      if (!this.match(TokenType.AN))
        this.error(
          "SYN006",
          `Expected AN after the first operand of ${token.lexeme}.`,
          this.current().span,
        );
      const right = this.parseOperand();
      return {
        kind: "BinaryExpression",
        operator,
        left,
        right,
        span: joinSpans(token.span, right.span),
      };
    }

    return this.missingExpression();
  }

  private parseIdentifierExpression(token: Token): ExpressionNode {
    const isUnsupported =
      UNSUPPORTED_EXPRESSION_WORDS.has(token.lexeme) ||
      (UNSUPPORTED_OF_WORDS.has(token.lexeme) &&
        this.tokens[this.index + 1]?.lexeme === "OF");
    if (isUnsupported) {
      this.error(
        "SYN009",
        `'${token.lexeme}' expressions are not supported yet.`,
        token.span,
      );
      while (
        !this.isAtSeparator() &&
        !BLOCK_BOUNDARIES.has(this.current().type)
      )
        this.advance();
      return { kind: "ErrorExpression", span: token.span };
    }
    this.advance();
    return { kind: "Identifier", name: token.lexeme, span: token.span };
  }

  private parseOperand(): ExpressionNode {
    return EXPRESSION_START.has(this.current().type)
      ? this.parseExpression()
      : this.missingExpression();
  }

  private missingExpression(): ExpressionNode {
    const token = this.current();
    this.error("SYN005", "Expected an expression.", token.span);
    if (!this.isAtSeparator() && !BLOCK_BOUNDARIES.has(token.type))
      this.advance();
    return { kind: "ErrorExpression", span: token.span };
  }

  // ---------------------------------------------------------------- helpers

  private error(code: ParserDiagnosticCode, message: string, span: SourceSpan) {
    this.diagnostics.error(code, message, span);
  }

  private isAtSeparator(): boolean {
    return SEPARATORS.has(this.current().type);
  }

  /** Consumes any run of separators; returns whether at least one was consumed. */
  private skipSeparators(): boolean {
    let skipped = false;
    while (this.isAtSeparator()) {
      this.advance();
      skipped = true;
    }
    return skipped;
  }

  /** Advances to the next separator, one of `extra`, or EOF (all exclusive). */
  private synchronize(extra: readonly TokenType[]) {
    while (
      !this.isAtEnd() &&
      !this.isAtSeparator() &&
      !extra.includes(this.current().type)
    ) {
      this.advance();
    }
  }

  /** Advances until one of `types` or EOF, crossing line boundaries. */
  private skipUntil(types: readonly TokenType[]) {
    while (!this.isAtEnd() && !types.includes(this.current().type))
      this.advance();
  }

  private current(): Token {
    return this.tokens[Math.min(this.index, this.tokens.length - 1)];
  }

  private previous(): Token {
    return this.tokens[Math.max(0, this.index - 1)];
  }

  private peekType(distance: number): TokenType {
    return this.tokens[Math.min(this.index + distance, this.tokens.length - 1)]
      .type;
  }

  private match(type: TokenType): boolean {
    if (this.current().type !== type) return false;
    this.advance();
    return true;
  }

  private advance(): Token {
    const token = this.current();
    if (!this.isAtEnd()) this.index++;
    return token;
  }

  private isAtEnd(): boolean {
    return this.current().type === TokenType.EOF;
  }
}

export function parseTokens(tokens: readonly Token[]): ParseResult {
  return new Parser(tokens).parse();
}
