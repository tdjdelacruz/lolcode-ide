import { describe, expect, it } from "vitest";
import { tokenize } from "../../src/lexer";
import { parseTokens } from "../../src/parser";
import { analyze } from "../../src/semantic";
import { program } from "../helpers";

function analyzeSource(source: string) {
  const lexed = tokenize(source);
  const parsed = parseTokens(lexed.tokens);
  return { lexed, parsed, semantic: analyze(parsed.ast) };
}

describe("semantic analyzer", () => {
  it("accepts a declared and initialized numeric variable", () => {
    const result = analyzeSource(
      "HAI 1.3\nI HAS A total ITZ SUM OF 10 AN 20\nVISIBLE total\nKTHXBYE",
    );
    expect(result.semantic.diagnostics).toHaveLength(0);
    expect(result.semantic.symbols.get("total")?.type).toBe("NUMBR");
  });

  it("reports use of an undeclared variable", () => {
    const result = analyzeSource("HAI 1.3\nVISIBLE missing\nKTHXBYE");
    expect(result.semantic.diagnostics.map((d) => d.code)).toContain("SEM002");
  });

  it("reports a duplicate declaration", () => {
    const result = analyzeSource(
      "HAI 1.3\nI HAS A score ITZ 1\nI HAS A score ITZ 2\nKTHXBYE",
    );
    expect(result.semantic.diagnostics.map((d) => d.code)).toContain("SEM001");
  });

  it("reports arithmetic with a non-numeric operand", () => {
    const result = analyzeSource(
      'HAI 1.3\nI HAS A answer ITZ SUM OF "hello" AN 2\nKTHXBYE',
    );
    expect(result.semantic.diagnostics.map((d) => d.code)).toContain("SEM005");
  });

  it("reports use before initialization", () => {
    const result = analyzeSource(
      "HAI 1.3\nI HAS A value\nVISIBLE value\nKTHXBYE",
    );
    expect(result.semantic.diagnostics.map((d) => d.code)).toContain("SEM003");
  });
});

const codes = (source: string) =>
  analyzeSource(source).semantic.diagnostics.map((d) => d.code);
const symbol = (source: string, name: string) =>
  analyzeSource(source).semantic.symbols.get(name);

describe("semantic analyzer: IT and conditionals", () => {
  it("sets IT from a bare expression so O RLY? is valid", () => {
    const source = program(
      "I HAS A age ITZ 20",
      "BOTH SAEM age AN 20",
      "O RLY?",
      "  YA RLY",
      '    VISIBLE "adult"',
      "  NO WAI",
      '    VISIBLE "minor"',
      "OIC",
    );
    expect(codes(source)).toEqual([]);
    expect(analyzeSource(source).semantic.it).toEqual({
      type: "TROOF",
      initialized: true,
    });
  });

  it("reports O RLY? before IT has a value", () => {
    expect(codes(program("O RLY?", "YA RLY", "VISIBLE 1", "OIC"))).toEqual([
      "SEM008",
    ]);
  });

  it("warns when IT is not a TROOF at O RLY?", () => {
    const r = analyzeSource(
      program("SUM OF 1 AN 2", "O RLY?", "YA RLY", "VISIBLE 1", "OIC"),
    );
    expect(r.semantic.diagnostics).toMatchObject([
      { code: "SEM010", severity: "warning" },
    ]);
  });

  it("lets IT be read as an expression", () => {
    const r = analyzeSource(program('"hi"', "I HAS A copy ITZ IT"));
    expect(r.semantic.diagnostics).toEqual([]);
    expect(r.semantic.symbols.get("copy")?.type).toBe("YARN");
  });

  it("reports reading IT before it has a value", () => {
    expect(codes(program("VISIBLE IT"))).toEqual(["SEM008"]);
  });

  it("does not leak branch-local declarations", () => {
    const source = program(
      "WIN",
      "O RLY?",
      "YA RLY",
      "I HAS A inner ITZ 1",
      "OIC",
      "VISIBLE inner",
    );
    expect(codes(source)).toEqual(["SEM002"]);
  });

  it("widens NUMBR/NUMBAR assignments across branches to NUMBAR", () => {
    const source = program(
      "I HAS A n ITZ 0",
      "WIN",
      "O RLY?",
      "YA RLY",
      "n R 1",
      "NO WAI",
      "n R 1.5",
      "OIC",
    );
    expect(symbol(source, "n")?.type).toBe("NUMBAR");
  });

  it("marks conflicting branch types as UNKNOWN", () => {
    const source = program(
      "I HAS A v ITZ 0",
      "WIN",
      "O RLY?",
      "YA RLY",
      'v R "a"',
      "NO WAI",
      "v R 1",
      "OIC",
    );
    expect(symbol(source, "v")?.type).toBe("UNKNOWN");
  });

  it("only treats a variable as initialized if both branches assign it", () => {
    const source = program(
      "I HAS A v",
      "WIN",
      "O RLY?",
      "YA RLY",
      "v R 1",
      "OIC",
    );
    expect(symbol(source, "v")?.initialized).toBe(false);
  });
});

describe("semantic analyzer: types and operators", () => {
  it.each([
    ["SUM OF 1 AN 2", "NUMBR"],
    ["SUM OF 1 AN 2.5", "NUMBAR"],
    ["QUOSHUNT OF 4 AN 2", "NUMBAR"],
    ["BIGGR OF 1 AN 2", "NUMBR"],
    ["BOTH OF WIN AN FAIL", "TROOF"],
    ["NOT FAIL", "TROOF"],
    ["DIFFRINT 1 AN 2.0", "TROOF"],
    ['BOTH SAEM "a" AN "b"', "TROOF"],
  ])("infers %s as %s", (expression, type) => {
    expect(symbol(program(`I HAS A v ITZ ${expression}`), "v")?.type).toBe(
      type,
    );
  });

  it.each([
    ["DIFF OF WIN AN 1", "SEM005"],
    ["EITHER OF 1 AN WIN", "SEM006"],
    ["NOT 1", "SEM006"],
    ['BOTH SAEM 1 AN "1"', "SEM007"],
    ["BOTH SAEM NOOB AN 1", "SEM009"],
    ["QUOSHUNT OF 5 AN 0", "SEM011"],
    ["MOD OF 5 AN 0", "SEM011"],
  ])("reports %s as %s", (expression, code) => {
    expect(codes(program(`VISIBLE ${expression}`))).toEqual([code]);
  });

  it("does not cascade errors through UNKNOWN operands", () => {
    expect(codes(program("VISIBLE SUM OF SUM OF missing AN 1 AN 2"))).toEqual([
      "SEM002",
    ]);
  });

  it("types GIMMEH targets as YARN", () => {
    const source = program("I HAS A name", "GIMMEH name");
    expect(symbol(source, "name")).toMatchObject({
      type: "YARN",
      initialized: true,
    });
  });

  it("reports GIMMEH and assignment on undeclared variables", () => {
    expect(codes(program("GIMMEH who", "who R 1"))).toEqual([
      "SEM002",
      "SEM004",
    ]);
  });

  it("points duplicate declarations at the original", () => {
    const [d] = analyzeSource(program("I HAS A x ITZ 1", "I HAS A x ITZ 2"))
      .semantic.diagnostics;
    expect(d.span.start.line).toBe(3);
    expect(d.related?.[0].span.start.line).toBe(2);
  });

  it("updates the inferred type on reassignment", () => {
    expect(
      symbol(program("I HAS A x ITZ 1", 'x R "now text"'), "x")?.type,
    ).toBe("YARN");
  });
});
