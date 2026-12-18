import { describe, expect, it } from "vitest";
import { tokenize } from "../../src/lexer";
import { parseTokens } from "../../src/parser";
import { program } from "../helpers";
const parse = (s: string) => {
  const l = tokenize(s),
    p = parseTokens(l.tokens);
  return { ...p, diagnostics: [...l.diagnostics, ...p.diagnostics] };
};
describe("LOLCODE parser", () => {
  it("parses an empty program", () => {
    const r = parse("HAI 1.3\nKTHXBYE");
    expect(r.ast.body).toHaveLength(0);
    expect(r.diagnostics).toHaveLength(0);
  });
  it("parses declarations, assignment, input and output", () => {
    const r = parse(
      [
        "HAI 1.3",
        "I HAS A score ITZ 10",
        "score R SUM OF score AN 5",
        "GIMMEH score",
        "VISIBLE score",
        "KTHXBYE",
      ].join("\n"),
    );
    expect(r.ast.body.map((n) => n.kind)).toEqual([
      "VariableDeclaration",
      "Assignment",
      "Input",
      "Output",
    ]);
    expect(r.diagnostics).toHaveLength(0);
  });
  it("parses nested prefix expressions", () => {
    const r = parse("HAI 1.3\nVISIBLE SUM OF 2 AN PRODUKT OF 3 AN 4\nKTHXBYE");
    const n = r.ast.body[0];
    expect(n.kind).toBe("Output");
    if (n.kind === "Output") {
      expect(n.values[0].kind).toBe("BinaryExpression");
      if (n.values[0].kind === "BinaryExpression")
        expect(n.values[0].right.kind).toBe("BinaryExpression");
    }
    expect(r.diagnostics).toHaveLength(0);
  });
  it("parses nested conditionals", () => {
    const r = parse(
      [
        "HAI 1.3",
        "O RLY?",
        "YA RLY",
        'VISIBLE "yes"',
        "O RLY?",
        "YA RLY",
        'VISIBLE "nested"',
        "OIC",
        "NO WAI",
        'VISIBLE "no"',
        "OIC",
        "KTHXBYE",
      ].join("\n"),
    );
    expect(r.ast.body[0].kind).toBe("Conditional");
    expect(r.diagnostics).toHaveLength(0);
  });
  it("reports missing AN, terminator and empty output", () => {
    const r = parse("HAI 1.3\nVISIBLE SUM OF 1 2\nVISIBLE");
    expect(r.diagnostics.some((d) => d.code === "SYN006")).toBe(true);
    expect(r.diagnostics.some((d) => d.code === "SYN003")).toBe(true);
    expect(r.diagnostics.some((d) => d.code === "SYN010")).toBe(true);
  });
  it("does not mutate lexer tokens", () => {
    const tokens = tokenize("HAI 1.3\nKTHXBYE").tokens,
      before = [...tokens];
    parseTokens(tokens);
    expect(tokens).toEqual(before);
  });
});

describe("LOLCODE parser: program framing", () => {
  it("allows blank lines and comments before HAI and after KTHXBYE", () => {
    const r = parse("BTW intro\n\nHAI 1.3\nVISIBLE 1\nKTHXBYE\n\n");
    expect(r.diagnostics).toEqual([]);
  });

  it("reports an unsupported version", () => {
    const r = parse("HAI 1.2\nKTHXBYE");
    expect(r.diagnostics.map((d) => d.code)).toEqual(["SYN002"]);
  });

  it("reports content after KTHXBYE", () => {
    const r = parse("HAI 1.3\nKTHXBYE\nVISIBLE 1");
    expect(r.diagnostics.map((d) => d.code)).toEqual(["SYN008"]);
  });

  it("tags every diagnostic with its stage", () => {
    const r = parseTokens(tokenize("VISIBLE").tokens);
    expect(r.diagnostics.every((d) => d.stage === "parser")).toBe(true);
  });
});

describe("LOLCODE parser: statements", () => {
  it("parses a bare expression as an expression statement", () => {
    const r = parse(program("BOTH SAEM 1 AN 1"));
    expect(r.diagnostics).toEqual([]);
    expect(r.ast.body[0]).toMatchObject({
      kind: "ExpressionStatement",
      expression: { kind: "BinaryExpression", operator: "BOTH_SAEM" },
    });
  });

  it("accepts commas as statement separators", () => {
    const r = parse(program("I HAS A x ITZ 1, VISIBLE x"));
    expect(r.diagnostics).toEqual([]);
    expect(r.ast.body.map((n) => n.kind)).toEqual([
      "VariableDeclaration",
      "Output",
    ]);
  });

  it("records the span of declared names", () => {
    const r = parse(program("I HAS A total ITZ 1"));
    const decl = r.ast.body[0];
    expect(decl.kind === "VariableDeclaration" && decl.nameSpan.start).toEqual({
      line: 2,
      column: 9,
      offset: 16,
    });
  });

  it("rejects declaring or assigning IT", () => {
    const r = parse(program("I HAS A IT ITZ 1", "IT R 2"));
    expect(r.diagnostics.map((d) => d.code)).toEqual(["SYN004", "SYN004"]);
  });

  it.each([
    ["MEBBE WIN"],
    ["IM IN YR loop"],
    ["x IS NOW A NUMBR"],
    ["VISIBLE SMOOSH 1 AN 2 MKAY"],
    ["VISIBLE ALL OF WIN AN FAIL MKAY"],
  ])("reports unsupported construct %j as SYN009", (statement) => {
    const r = parse(program(statement));
    expect(r.diagnostics.map((d) => d.code)).toContain("SYN009");
  });

  it("recovers after a bad statement and keeps parsing", () => {
    const r = parse(program("I HAS A", "VISIBLE 1"));
    expect(r.diagnostics.map((d) => d.code)).toEqual(["SYN004"]);
    expect(r.ast.body.map((n) => n.kind)).toEqual(["ErrorStatement", "Output"]);
  });

  it("reports a conditional missing OIC", () => {
    const r = parse(program("WIN", "O RLY?", "YA RLY", "VISIBLE 1"));
    expect(r.diagnostics.map((d) => d.code)).toContain("SYN007");
  });

  it("reports a missing separator between statements", () => {
    const r = parse(program("VISIBLE 1 GIMMEH x"));
    expect(r.diagnostics.map((d) => d.code)).toContain("SYN008");
  });
});
