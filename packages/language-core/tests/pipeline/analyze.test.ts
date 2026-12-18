import { describe, expect, it } from "vitest";
import { DIAGNOSTIC_CATALOG, analyzeSource } from "../../src";
import { program } from "../helpers";

describe("language analysis pipeline", () => {
  it("analyzes a valid LOLCODE program", () => {
    const source = `HAI 1.3
I HAS A total ITZ SUM OF 10 AN 20
VISIBLE total
KTHXBYE`;

    const result = analyzeSource(source);

    expect(result.tokens.length).toBeGreaterThan(0);
    expect(result.ast.kind).toBe("Program");
    expect(result.diagnostics).toHaveLength(0);
    expect(result.hasErrors).toBe(false);
    expect(result.semantic.symbols.get("total")?.type).toBe("NUMBR");
  });

  it("combines lexer, parser, and semantic diagnostics", () => {
    const source = `HAI 1.3
VISIBLE missing
VISIBLE @
KTHXBYE`;

    const result = analyzeSource(source);

    expect(result.diagnostics.length).toBeGreaterThan(0);
    expect(result.hasErrors).toBe(true);
  });

  it("returns the original source", () => {
    const source = `HAI 1.3
KTHXBYE`;

    const result = analyzeSource(source);

    expect(result.source).toBe(source);
  });
});

describe("language analysis pipeline: diagnostics", () => {
  it("orders diagnostics by position and tags each stage", () => {
    const r = analyzeSource('HAI 1.3\nVISIBLE missing\nVISIBLE "open\nKTHXBYE');
    expect(
      r.diagnostics.map((d) => [d.code, d.stage, d.span.start.line]),
    ).toEqual([
      ["SEM002", "semantic", 2],
      ["LEX001", "lexer", 3],
    ]);
  });

  it("counts errors and warnings separately", () => {
    const r = analyzeSource(
      program("1", "O RLY?", "YA RLY", "VISIBLE nope", "OIC"),
    );
    expect(r.warningCount).toBe(1);
    expect(r.errorCount).toBe(1);
    expect(r.hasErrors).toBe(true);
  });

  it("is not an error to only have warnings", () => {
    const r = analyzeSource(
      program('"text"', "O RLY?", "YA RLY", "VISIBLE 1", "OIC"),
    );
    expect(r.hasErrors).toBe(false);
  });

  it("never throws, even on arbitrary input", () => {
    for (const source of [
      "",
      "\n\n",
      "KTHXBYE HAI",
      "O RLY? OIC NO WAI",
      '"""',
      "SUM OF AN AN",
    ]) {
      expect(() => analyzeSource(source)).not.toThrow();
    }
  });

  it("has a catalog entry for every diagnostic it emits", () => {
    const known = new Set(DIAGNOSTIC_CATALOG.map((entry) => entry.code));
    const r = analyzeSource(
      '@ HAI 1.2\nVISIBLE\nI HAS A IT\nSUM OF "a" AN 1\nMEBBE\nO RLY?',
    );
    for (const d of r.diagnostics) expect(known).toContain(d.code);
    expect(new Set(DIAGNOSTIC_CATALOG.map((e) => e.code)).size).toBe(
      DIAGNOSTIC_CATALOG.length,
    );
  });
});
