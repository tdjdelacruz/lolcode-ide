export interface Example {
  name: string;
  code: string;
}

const program = (...lines: string[]) =>
  ["HAI 1.3", ...lines, "KTHXBYE"].join("\n");

export const starterCode = program(
  "BTW Welcome to LOLCODE Studio! Problems are checked as you type.",
  'I HAS A name ITZ "World"',
  "I HAS A score ITZ SUM OF 10 AN 20",
  'VISIBLE "Hello, " name',
  "",
  "BOTH SAEM score AN 30 BTW a bare expression stores its value in IT",
  "O RLY?",
  "  YA RLY",
  '    VISIBLE "Perfect score!"',
  "  NO WAI",
  '    VISIBLE "Keep trying"',
  "OIC",
);

export const examples: readonly Example[] = [
  { name: "Hello World", code: program('VISIBLE "Hello, World!"') },
  {
    name: "Variables and arithmetic",
    code: program(
      "I HAS A first ITZ 10",
      "I HAS A second ITZ 20",
      "I HAS A total ITZ SUM OF first AN second",
      "I HAS A average ITZ QUOSHUNT OF total AN 2",
      'VISIBLE "Total: " total ", average: " average',
    ),
  },
  {
    name: "Input and conditionals",
    code: program(
      "I HAS A answer",
      'VISIBLE "Wanna play? (YES/NO)"',
      "GIMMEH answer",
      'BOTH SAEM answer AN "YES"',
      "O RLY?",
      "  YA RLY",
      '    VISIBLE "Yay!"',
      "  NO WAI",
      '    VISIBLE "Ok, bye"',
      "OIC",
    ),
  },
  {
    name: "Semantic errors",
    code: program(
      'I HAS A total ITZ SUM OF "ten" AN 20',
      "I HAS A total ITZ 5",
      "VISIBLE missingVariable",
      "I HAS A ratio ITZ QUOSHUNT OF 10 AN 0",
    ),
  },
  {
    name: "Syntax errors",
    code: [
      "HAI 1.3",
      "I HAS A",
      "VISIBLE SUM OF 1 2",
      'VISIBLE "unterminated',
      "MEBBE WIN",
    ].join("\n"),
  },
];
